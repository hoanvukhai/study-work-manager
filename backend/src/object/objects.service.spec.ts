import { SpacesService } from '../space/spaces.service';
import { AccessService } from '../access/access.service';
import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ObjectsService } from './objects.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { RecurrenceService } from '../recurrence/recurrence.service';
import { ObjectType, TaskStatus, Priority, ObjectLifecycle } from '@prisma/client';

const mockAccess = {
  spaceRole: jest.fn().mockResolvedValue('OWNER'),
  rolesIn: jest.fn().mockImplementation(async (_u: string, ids: string[]) => new Map(ids.map((i) => [i, 'OWNER']))),
  objectAccess: jest.fn().mockImplementation(async (u: string, id: string) => ({ visibleSpaceIds: [], object: { id, userId: u, type: 'TASK', title: 't', status: null } })),
};

describe('ObjectsService (Unit Tests)', () => {
  let service: ObjectsService;
  let prisma: PrismaService;

  const mockPrismaService = {
    space: {
      findFirst: jest.fn(),
    },
    object: {
      create: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      deleteMany: jest.fn(),
      updateMany: jest.fn(),
    },
    spaceObject: {
      create: jest.fn(),
      createMany: jest.fn(),
      deleteMany: jest.fn(),
      findFirst: jest.fn().mockResolvedValue(null),
    },
    objectRelation: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      deleteMany: jest.fn(),
    },
    mapPosition: {
      deleteMany: jest.fn(),
    },
    $transaction: jest.fn((callback) => callback(mockPrismaService)),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ObjectsService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: RecurrenceService, useValue: { spawnNext: jest.fn() } },
        { provide: AccessService, useValue: mockAccess },
        { provide: SpacesService, useValue: { ensureDefault: jest.fn().mockResolvedValue({ id: 'default-space' }), purgeAllDeleted: jest.fn().mockResolvedValue({ spaces: 0, items: 0 }) } },
        { provide: NotificationsService, useValue: { onTaskFinished: jest.fn(), clearPendingReminders: jest.fn() } },
      ],
    }).compile();

    service = module.get<ObjectsService>(ObjectsService);
    prisma = module.get<PrismaService>(PrismaService);
    jest.clearAllMocks();
  });

  describe('create', () => {
    const userId = 'user-uuid-1';

    it('1. Nên ném lỗi BadRequestException nếu tạo EVENT có endAt <= startAt (SEC-06, QD-07)', async () => {
      const invalidEventDto = {
        type: ObjectType.EVENT,
        title: 'Buổi họp lỗi thời gian',
        startAt: '2026-10-15T10:00:00.000Z',
        endAt: '2026-10-15T09:00:00.000Z', // Kết thúc trước bắt đầu
      };

      await expect(service.create(userId, invalidEventDto)).rejects.toThrow(BadRequestException);
    });

    it('2. Nên ném lỗi BadRequestException nếu tạo ghi chú có nguồn (hoặc REFERENCE cũ, QD-61) có URL sai định dạng (SEC-06, QD-07)', async () => {
      const invalidRefDto = {
        type: ObjectType.REFERENCE,
        title: 'Tài liệu không có link hợp lệ',
        url: 'invalid-url-string',
      };

      await expect(service.create(userId, invalidRefDto)).rejects.toThrow(BadRequestException);
    });

    it('3. Nên tạo thành công TASK với status mặc định là TODO và priority là MEDIUM (BUG-07 Transaction)', async () => {
      const taskDto = {
        type: ObjectType.TASK,
        title: 'Nhiệm vụ kiểm thử',
        steps: [{ text: 'Bước 1', done: false }],
      };

      const createdObj = {
        id: 'obj-uuid-1',
        userId,
        ...taskDto,
        status: TaskStatus.TODO,
        priority: Priority.MEDIUM,
        lifecycle: ObjectLifecycle.ACTIVE,
      };

      mockPrismaService.object.create.mockResolvedValue(createdObj);
      mockPrismaService.object.findFirst.mockResolvedValue(createdObj);

      const result = await service.create(userId, taskDto);

      expect(mockPrismaService.$transaction).toHaveBeenCalled();
      expect(mockPrismaService.object.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          userId,
          type: ObjectType.TASK,
          title: 'Nhiệm vụ kiểm thử',
          steps: [{ text: 'Bước 1', done: false }],
          body: null,
          status: TaskStatus.TODO,
          priority: Priority.MEDIUM,
          lifecycle: ObjectLifecycle.ACTIVE,
        }),
      });
      expect(result).toEqual(createdObj);
    });
  });

  describe('updateLifecycle', () => {
    const userId = 'user-uuid-1';
    const objectId = 'obj-uuid-1';

    it('4. Nên cập nhật vòng đời sang TRASH và ghi nhận deletedAt (QD-05)', async () => {
      mockPrismaService.object.findFirst.mockResolvedValue({ id: objectId, userId });
      mockPrismaService.object.update.mockResolvedValue({
        id: objectId,
        lifecycle: ObjectLifecycle.TRASH,
        deletedAt: new Date(),
      });

      await service.updateLifecycle(userId, objectId, 'TRASH');

      expect(mockPrismaService.object.update).toHaveBeenCalledWith({
        where: { id: objectId },
        data: expect.objectContaining({
          lifecycle: ObjectLifecycle.TRASH,
          deletedAt: expect.any(Date),
        }),
      });
    });

    it('5. Khôi phục từ Thùng rác luôn về ACTIVE, bỏ deletedAt (không còn Lưu trữ từng mục, 22/11)', async () => {
      mockPrismaService.object.findFirst.mockResolvedValue({ id: objectId, userId, lifecycle: ObjectLifecycle.TRASH, deletedAt: new Date() });
      mockPrismaService.object.update.mockResolvedValue({ id: objectId, lifecycle: ObjectLifecycle.ACTIVE, deletedAt: null });

      await service.updateLifecycle(userId, objectId, 'RESTORE');

      expect(mockPrismaService.object.update).toHaveBeenCalledWith({
        where: { id: objectId },
        data: { lifecycle: ObjectLifecycle.ACTIVE, deletedAt: null },
      });
    });

    it('6. Không khôi phục được mục khi Không gian của nó còn trong Thùng rác (QD-05)', async () => {
      mockPrismaService.object.findFirst.mockResolvedValue({ id: objectId, userId, lifecycle: ObjectLifecycle.TRASH });
      mockPrismaService.spaceObject.findFirst.mockResolvedValueOnce({ space: { name: 'Đồ án' } });

      await expect(service.updateLifecycle(userId, objectId, 'RESTORE')).rejects.toThrow('Khôi phục Không gian «Đồ án» trước');
      expect(mockPrismaService.object.update).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    const userId = 'user-uuid-1';
    const objectId = 'obj-uuid-1';

    it('7. Không cho phép cập nhật nếu sự kiện sửa endAt <= startAt (SEC-06)', async () => {
      mockPrismaService.object.findFirst.mockResolvedValue({
        id: objectId,
        userId,
        type: ObjectType.EVENT,
        startAt: new Date('2026-10-15T10:00:00.000Z'),
        endAt: new Date('2026-10-15T12:00:00.000Z'),
      });

      await expect(
        service.update(userId, objectId, {
          endAt: '2026-10-15T09:00:00.000Z',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('8. Chuyển việc đang thuộc Mốc sang Không gian khác: việc rời mốc, trả leftMilestoneId (QD-46)', async () => {
      mockPrismaService.object.findFirst.mockResolvedValue({ id: objectId, userId, type: ObjectType.TASK, kind: null, title: 'Việc' });
      mockPrismaService.objectRelation.findFirst.mockResolvedValue({ id: 'rel-1', fromObjectId: 'mile-1' });
      mockPrismaService.$transaction.mockImplementationOnce(async (ops: unknown) => ops);

      const res = await service.attachToSpace(userId, 'space-b', objectId);

      expect(res.leftMilestoneId).toBe('mile-1');
      expect(mockPrismaService.spaceObject.createMany).toHaveBeenCalledWith({ data: [{ spaceId: 'space-b', objectId }] });
      expect(mockPrismaService.objectRelation.deleteMany).toHaveBeenCalledWith({ where: { toObjectId: objectId, relationType: 'PARENT_OF' } });
    });

    it('8b. Chuyển một Mốc thì các việc trong mốc đi theo, không gỡ liên kết nào (QD-46)', async () => {
      mockPrismaService.object.findFirst.mockResolvedValue({ id: objectId, userId, type: ObjectType.TASK, kind: 'MILESTONE', title: 'Mốc' });
      mockPrismaService.objectRelation.findMany.mockResolvedValue([{ toObjectId: 'k1' }, { toObjectId: 'k2' }]);
      mockPrismaService.$transaction.mockImplementationOnce(async (ops: unknown) => ops);

      const res = await service.attachToSpace(userId, 'space-b', objectId);

      expect(res.movedCount).toBe(3);
      expect(res.leftMilestoneId).toBeNull();
      expect(mockPrismaService.spaceObject.deleteMany).toHaveBeenCalledWith({ where: { objectId: { in: [objectId, 'k1', 'k2'] } } });
      expect(mockPrismaService.objectRelation.deleteMany).not.toHaveBeenCalled();
      // Sang bản đồ khác: bỏ vị trí cũ của cả mốc lẫn các việc đi theo (QD-59)
      expect(mockPrismaService.mapPosition.deleteMany).toHaveBeenCalledWith({ where: { objectId: { in: [objectId, 'k1', 'k2'] } } });
    });

    it('8c. «Chuyển» vào đúng Không gian đang ở thì giữ vị trí trên Bản đồ (QD-59)', async () => {
      mockPrismaService.object.findFirst.mockResolvedValue({ id: objectId, userId, type: ObjectType.NOTE, kind: null, title: 'Ghi chú' });
      mockPrismaService.objectRelation.findFirst.mockResolvedValue(null);
      mockPrismaService.spaceObject.findFirst.mockResolvedValueOnce({ spaceId: 'space-b' });
      mockPrismaService.$transaction.mockImplementationOnce(async (ops: unknown) => ops);

      await service.attachToSpace(userId, 'space-b', objectId);

      expect(mockPrismaService.mapPosition.deleteMany).not.toHaveBeenCalled();
    });

    it('9. Dọn sạch Thùng rác xóa vĩnh viễn các đối tượng TRASH của user (BUG-03)', async () => {
      mockPrismaService.object.deleteMany.mockResolvedValue({ count: 2 });

      const res = await service.emptyTrash(userId);

      // Chỉ xoá các mục TRASH của user, không đụng mục đi theo Không gian đã xoá (Không gian đó được dọn riêng)
      expect(mockPrismaService.object.deleteMany).toHaveBeenCalledWith({
        where: expect.objectContaining({ userId, lifecycle: ObjectLifecycle.TRASH, NOT: expect.anything() }),
      });
      expect(res.count).toBe(2);
    });
  });
});
