import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { SpacesService, sanitizeSettings } from './spaces.service';
import { PrismaService } from '../prisma/prisma.service';

describe('SpacesService (Unit Tests)', () => {
  let service: SpacesService;
  let prisma: PrismaService;

  const mockPrismaService = {
    space: {
      create: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    taskColumn: {
      count: jest.fn().mockResolvedValue(0),
      createMany: jest.fn(),
    },
    $executeRaw: jest.fn(),
    $transaction: jest.fn((cb) => cb(mockPrismaService)),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SpacesService,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    service = module.get<SpacesService>(SpacesService);
    prisma = module.get<PrismaService>(PrismaService);
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('1. Nên tạo Space độc lập không có parentId (QD-02, triệt tiêu SEC-01)', async () => {
      const userId = 'user-uuid-1';
      const dto = {
        name: 'Đồ án tốt nghiệp',
        description: 'Mô tả',
        icon: '🎓',
        color: '#1a73e8',
        settings: { enableKanban: true },
      };

      const createdSpace = {
        id: 'space-uuid-1',
        userId,
        ...dto,
        archivedAt: null,
      };

      mockPrismaService.space.create.mockResolvedValue(createdSpace);

      const result = await service.create(userId, dto);

      expect(mockPrismaService.space.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          userId,
          name: 'Đồ án tốt nghiệp',
          settings: { enableKanban: true },
        }),
      });
      expect(result).toEqual(createdSpace);
      // Không gian mới có sẵn 4 cột trạng thái (QD-49)
      const cols = mockPrismaService.taskColumn.createMany.mock.calls[0][0].data.map((c: { name: string; group: string }) => `${c.group}:${c.name}`);
      expect(cols).toEqual(['TODO:Cần làm', 'IN_PROGRESS:Đang làm', 'DONE:Xong', 'CANCELLED:Đã huỷ']);
    });
  });

  describe('findAll', () => {
    it('2. Mặc định chỉ lấy các Space chưa lưu trữ (archivedAt = null) (QD-04)', async () => {
      const userId = 'user-uuid-1';
      mockPrismaService.space.findMany.mockResolvedValue([]);

      await service.findAll(userId, false);

      expect(mockPrismaService.space.findMany).toHaveBeenCalledWith({
        where: {
          userId,
          deletedAt: null,
          archivedAt: null,
        },
        orderBy: { createdAt: 'asc' },
        include: expect.objectContaining({ _count: { select: expect.objectContaining({ spaceObjects: true }) } }),
      });
    });
  });

  describe('remove', () => {
    it('3. Xoá Không gian là xoá mềm: đặt deletedAt, mục chuyển vào Thùng rác, không xoá dòng nào (plan/14 §3.11)', async () => {
      const userId = 'user-uuid-1';
      const spaceId = 'space-uuid-1';

      mockPrismaService.space.findFirst.mockResolvedValue({ id: spaceId, userId });
      mockPrismaService.space.count.mockResolvedValue(1); // còn một Không gian khác
      mockPrismaService.space.update.mockResolvedValue({ id: spaceId });
      mockPrismaService.$executeRaw.mockResolvedValue(3);

      const result = await service.remove(userId, spaceId);

      expect(mockPrismaService.space.update).toHaveBeenCalledWith({ where: { id: spaceId }, data: { deletedAt: expect.any(Date) } });
      expect(mockPrismaService.space.delete).not.toHaveBeenCalled();
      expect(result.trashedItems).toBe(3);
    });

    it('4. Không xoá được Không gian cuối cùng', async () => {
      mockPrismaService.space.findFirst.mockResolvedValue({ id: 's1', userId: 'u1' });
      mockPrismaService.space.count.mockResolvedValue(0);
      await expect(service.remove('u1', 's1')).rejects.toThrow('Bạn cần giữ ít nhất một Không gian');
      expect(mockPrismaService.space.update).not.toHaveBeenCalled();
    });
  });

  describe('ensureDefault', () => {
    it('5. Có Không gian dùng được thì dùng cái cũ nhất, không tạo thêm', async () => {
      mockPrismaService.space.findFirst.mockResolvedValue({ id: 'old' });
      expect((await service.ensureDefault('u1')).id).toBe('old');
      expect(mockPrismaService.space.findFirst).toHaveBeenCalledWith({ where: { userId: 'u1', archivedAt: null, deletedAt: null }, orderBy: { createdAt: 'asc' } });
      expect(mockPrismaService.space.create).not.toHaveBeenCalled();
    });

    it('6. Chưa có thì tạo «Không gian của tôi»', async () => {
      mockPrismaService.space.findFirst.mockResolvedValue(null);
      mockPrismaService.space.create.mockResolvedValue({ id: 'new' });
      await service.ensureDefault('u1');
      expect(mockPrismaService.space.create).toHaveBeenCalledWith({ data: expect.objectContaining({ userId: 'u1', name: 'Không gian của tôi' }) });
    });
  });

  describe('enableFocus', () => {
    it('7. Giữ khoá enableFocus, bỏ khoá lạ', () => {
      expect(sanitizeSettings({ enableFocus: true, lạ: true })).toEqual({ enableFocus: true });
    });
  });
});
