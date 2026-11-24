import { Injectable, Logger, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateObjectDto } from './dto/create-object.dto';
import { UpdateObjectDto } from './dto/update-object.dto';
import { QueryObjectsDto } from './dto/query-objects.dto';
import { NotificationsService } from '../notifications/notifications.service';
import { RecurrenceService } from '../recurrence/recurrence.service';
import { AccessService } from '../access/access.service';
import { ObjectKind, ObjectLifecycle, ObjectType, TaskStatus, Priority, RelationType } from '@prisma/client';
import { NOT_MILESTONE } from '../common/kinds';
import { SpacesService } from '../space/spaces.service';
import { RecurrenceDto } from './dto/recurrence.dto';
import { copyTitle, uncheckSteps } from './copy';
import { asJson, cleanSteps, uncheckAll } from './steps';

/** Giới hạn cứng số mục trả về một lần (chống truy vấn quá nặng). */
export const MAX_PAGE_SIZE = 500;

/** Mục và Không gian nằm trong Thùng rác quá ngần này ngày thì tự xoá hẳn (QD-36). */
export const TRASH_KEEP_DAYS = 30;

/** `kind` (Mốc; LEARNING là cũ) chỉ dùng cho Việc (CHECK objects_kind_type); báo lỗi tiếng Việt thay vì lỗi CSDL. */
export function assertKindFits(type: ObjectType, kind: ObjectKind | null | undefined) {
  if (!kind) return;
  if (type !== ObjectType.TASK) throw new BadRequestException('Phân loại này không dùng được cho loại mục đã chọn');
}

@Injectable()
export class ObjectsService {
  private readonly logger = new Logger(ObjectsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly recurrence: RecurrenceService,
    private readonly access: AccessService,
    private readonly spaces: SpacesService,
  ) {}

  async create(userId: string, dto: CreateObjectDto) {
    // Thư viện đã gộp vào Ghi chú (QD-61): «Tài liệu» là ghi chú có nguồn. Nhận REFERENCE (cũ) như NOTE.
    if (dto.type === ObjectType.REFERENCE) dto.type = ObjectType.NOTE;
    const spaceIds = dto.spaceId ? [dto.spaceId] : [];
    assertKindFits(dto.type, dto.kind);
    if (spaceIds.length > 0) {
      // Chỉ chủ Không gian mới tạo được mục trong đó
      const roles = await this.access.rolesIn(userId, spaceIds);
      const allowed = spaceIds.every((sid) => roles.has(sid));
      if (!allowed) {
        throw new NotFoundException('Không tìm thấy Không gian được chọn');
      }
    }
    // Kiểm tra ràng buộc theo loại đối tượng (QD-07, SEC-06)
    if (dto.type === ObjectType.EVENT) {
      if (!dto.startAt) {
        throw new BadRequestException('Sự kiện bắt buộc phải có thời gian bắt đầu');
      }
      if (dto.startAt && dto.endAt) {
        if (new Date(dto.endAt).getTime() <= new Date(dto.startAt).getTime()) {
          throw new BadRequestException('Thời gian kết thúc phải sau thời gian bắt đầu');
        }
      }
    } else if (dto.type === ObjectType.TASK) {
      // Ngày bắt đầu của việc (Dòng thời gian, 24/11): không được sau hạn
      if (dto.startAt && dto.dueDate && new Date(dto.startAt).getTime() > new Date(dto.dueDate).getTime()) {
        throw new BadRequestException('Ngày bắt đầu phải trước hoặc cùng ngày với hạn');
      }
    } else if (dto.type === ObjectType.NOTE) {
      // Ghi chú có thể có nguồn (liên kết, video; QD-61): không bắt buộc, có thì phải hợp lệ
      if (dto.url?.trim()) {
        try {
          new URL(dto.url);
        } catch {
          throw new BadRequestException('Đường dẫn URL không hợp lệ');
        }
      }
    }

    this.assertRecurrenceAllowed(dto.type, dto.recurrence, dto.type === ObjectType.TASK ? dto.dueDate : dto.startAt);
    this.assertBodyAndSteps(dto.type, dto.kind ?? null, dto.body, dto.steps);

    if (dto.columnId && dto.type !== ObjectType.TASK) throw new BadRequestException('Chỉ công việc mới đặt vào cột');
    const defaultPriority =
      dto.type === ObjectType.TASK || dto.type === ObjectType.EVENT
        ? (dto.priority ?? Priority.MEDIUM)
        : null;

    // BUG-07: Đưa tạo Object và gán Space vào transaction
    const created = await this.prisma.$transaction(async (tx) => {
      // Mỗi mục thuộc đúng một Không gian: không nêu thì vào Không gian mặc định (plan/14 §3.9)
      const targetSpaceId = spaceIds[0] ?? (await this.spaces.ensureDefault(userId, tx)).id;
      // Cột tự đặt (QD-49): phải thuộc Không gian đó; trạng thái là nhóm của cột
      const column = dto.columnId ? await tx.taskColumn.findFirst({ where: { id: dto.columnId, spaceId: targetSpaceId } }) : null;
      if (dto.columnId && !column) throw new BadRequestException('Cột không thuộc Không gian của việc này');
      const defaultStatus = dto.type === ObjectType.TASK ? (column?.group ?? dto.status ?? TaskStatus.TODO) : null;

      const object = await tx.object.create({
        data: {
          userId,
          type: dto.type,
          title: dto.title.trim(),
          body: dto.type === ObjectType.NOTE ? dto.body?.trim() || null : null,
          steps: asJson(dto.type === ObjectType.TASK && dto.kind !== ObjectKind.MILESTONE ? cleanSteps(dto.steps) : []),
          status: defaultStatus,
          columnId: column?.id ?? null,
          priority: defaultPriority,
          dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
          startAt: dto.startAt ? new Date(dto.startAt) : null,
          endAt: dto.endAt ? new Date(dto.endAt) : null,
          url: dto.url?.trim() || null,
          estimatedMinutes: dto.type === ObjectType.TASK ? (dto.estimatedMinutes ?? null) : null,
          ...(dto.recurrence && { recurrence: dto.recurrence as unknown as Prisma.InputJsonValue }),
          completedAt: defaultStatus === TaskStatus.DONE ? new Date() : null,
          metadata: dto.metadata ?? {},
          lifecycle: ObjectLifecycle.ACTIVE,
          ...(dto.kind && { kind: dto.kind }),
        },
      });

      await tx.spaceObject.create({ data: { spaceId: targetSpaceId, objectId: object.id } });

      return object;
    });

    return this.findOne(userId, created.id);
  }

  /** Chỉ mục của chính người dùng (mỗi Không gian và mục trong đó thuộc về một người). */
  private buildWhere(userId: string, query: QueryObjectsDto): Prisma.ObjectWhereInput {
    return {
      userId,
      deletedAt: query.lifecycle === ObjectLifecycle.TRASH ? { not: null } : null,
      ...(query.lifecycle ? { lifecycle: query.lifecycle } : { lifecycle: ObjectLifecycle.ACTIVE }),
      ...(query.type && { type: query.type }),
      ...(query.kind && { kind: query.kind }),
      ...(query.plain === true || query.plain === 'true' ? NOT_MILESTONE : {}),
      ...(query.status && { status: query.status }),
      ...(query.priority && { priority: query.priority }),
      ...(query.spaceId && {
        spaceObjects: {
          some: { spaceId: query.spaceId },
        },
      }),
      // Mỗi mục đều thuộc một Không gian nên «chưa xếp» luôn rỗng (giữ tham số cho khỏi lỗi)
      ...(query.unassigned === true || query.unassigned === 'true' ? { id: { in: [] as string[] } } : {}),
      // Mục đi theo Không gian đã xoá không hiện riêng trong Thùng rác
      ...(query.lifecycle === ObjectLifecycle.TRASH ? { NOT: { spaceObjects: { some: { space: { deletedAt: { not: null } } } } } } : {}),
      ...(query.search && {
        OR: [
          { title: { contains: query.search, mode: 'insensitive' } },
          { body: { contains: query.search, mode: 'insensitive' } },
        ],
      }),
    };
  }

  /** Tổng số mục khớp bộ lọc (không tính giới hạn) — trả qua header X-Total-Count. */
  async countAll(userId: string, query: QueryObjectsDto) {
    return this.prisma.object.count({ where: this.buildWhere(userId, query) });
  }

  async findAll(userId: string, query: QueryObjectsDto) {
    const rows = await this.prisma.object.findMany({
      where: this.buildWhere(userId, query),
      orderBy: [{ createdAt: 'desc' }],
      take: Math.min(query.limit ?? MAX_PAGE_SIZE, MAX_PAGE_SIZE),
      skip: query.offset ?? 0,
      include: {
        spaceObjects: {
          include: {
            space: {
              select: { id: true, name: true, icon: true, color: true },
            },
          },
        },
        // Mốc chứa việc (PARENT_OF từ Mốc): Danh sách ghi tên mốc, tab Mốc tính tiến độ trong một lần gọi (24/11)
        incomingRel: {
          where: {
            relationType: RelationType.PARENT_OF,
            fromObject: { kind: ObjectKind.MILESTONE, lifecycle: ObjectLifecycle.ACTIVE, deletedAt: null },
          },
          select: { fromObject: { select: { id: true, title: true } } },
          take: 1,
        },
      },
    });
    return rows.map(({ incomingRel, ...o }) => ({ ...o, milestone: o.type === ObjectType.TASK ? (incomingRel?.[0]?.fromObject ?? null) : null }));
  }

  /** Chi tiết một mục (chỉ chủ mục). */
  async findAccessible(userId: string, id: string) {
    return this.findOne(userId, id);
  }

  async findOne(userId: string, id: string) {
    const object = await this.prisma.object.findFirst({
      where: { id, userId },
      include: {
        spaceObjects: {
          include: {
            space: {
              select: { id: true, name: true, icon: true, color: true },
            },
          },
        },
      },
    });

    if (!object) {
      throw new NotFoundException('Không tìm thấy mục được yêu cầu');
    }

    return object;
  }

  /**
   * «Bỏ qua lần này» của việc lặp (24/11, plan/13 K22): lần này thành Đã huỷ, sinh lần sau theo lịch cũ như khi xong
   * (xong muộn hay bỏ qua đều không làm lệch lịch lặp). Chỉ cho việc lặp chưa xong, chưa huỷ.
   */
  /**
   * Đặt mốc cho một việc (24/11): gỡ khỏi mốc cũ rồi gắn mốc mới trong một giao dịch; `milestoneId` null là gỡ khỏi mốc.
   * Cùng luật với gắn bằng liên kết (relations.service): mốc của chính mình, còn hoạt động, cùng Không gian; việc thường.
   */
  async setMilestone(userId: string, id: string, milestoneId: string | null) {
    const task = await this.findOne(userId, id);
    if (task.type !== ObjectType.TASK || task.kind === ObjectKind.MILESTONE) {
      throw new BadRequestException('Chỉ gắn được một việc vào Mốc');
    }
    let milestone: { id: string; title: string } | null = null;
    if (milestoneId) {
      const m = await this.prisma.object.findFirst({
        where: { id: milestoneId, userId, type: ObjectType.TASK, kind: ObjectKind.MILESTONE, lifecycle: ObjectLifecycle.ACTIVE, deletedAt: null },
        select: { id: true, title: true, spaceObjects: { select: { spaceId: true } } },
      });
      if (!m) throw new NotFoundException('Không tìm thấy mốc');
      if (m.spaceObjects[0]?.spaceId !== task.spaceObjects?.[0]?.spaceId) {
        throw new BadRequestException('Mốc và việc phải cùng một Không gian');
      }
      milestone = { id: m.id, title: m.title };
    }
    await this.prisma.$transaction([
      this.prisma.objectRelation.deleteMany({ where: { toObjectId: id, relationType: RelationType.PARENT_OF } }),
      ...(milestone ? [this.prisma.objectRelation.create({ data: { fromObjectId: milestone.id, toObjectId: id, relationType: RelationType.PARENT_OF } })] : []),
    ]);
    return { id, milestone };
  }

  /**
   * QD-76: nội dung (`body`) chỉ của Ghi chú, các bước (`steps`) chỉ của Việc thường (không phải Mốc).
   * Gửi chữ rỗng / danh sách rỗng cho loại khác thì bỏ qua; có nội dung thì 400.
   */
  private assertBodyAndSteps(type: ObjectType, kind: ObjectKind | null, body: string | undefined, steps: unknown[] | undefined) {
    if (type !== ObjectType.NOTE && body !== undefined && body.trim() !== '') throw new BadRequestException('Chỉ ghi chú mới có nội dung');
    if ((type !== ObjectType.TASK || kind === ObjectKind.MILESTONE) && steps !== undefined && steps.length > 0) {
      throw new BadRequestException(type === ObjectType.TASK ? 'Mốc không có các bước' : 'Chỉ việc mới có các bước');
    }
  }

  async skipOccurrence(userId: string, id: string) {
    const existing = await this.findOne(userId, id);
    if (existing.type !== ObjectType.TASK || !existing.recurrence) throw new BadRequestException('Chỉ việc lặp lại mới bỏ qua được một lần');
    if (existing.status === TaskStatus.DONE || existing.status === TaskStatus.CANCELLED) throw new BadRequestException('Việc này đã xong hoặc đã huỷ');
    await this.update(userId, id, { status: TaskStatus.CANCELLED } as UpdateObjectDto);
    const nextId = await this.recurrence.spawnNext(id);
    const next = nextId ? await this.prisma.object.findUnique({ where: { id: nextId }, select: { dueDate: true } }) : null;
    return { id, nextOccurrenceId: nextId, nextDueDate: next?.dueDate ?? null };
  }

  async update(userId: string, id: string, dto: UpdateObjectDto) {
    // Chỉ chủ mục sửa được (không tìm thấy hoặc của người khác đều trả 404)
    const ownerId = userId;
    const existing = await this.findOne(ownerId, id);

    // Phân loại (Mốc) chỉ dùng cho Việc
    if (dto.kind !== undefined) assertKindFits(existing.type, dto.kind);
    // Nội dung chỉ của Ghi chú, các bước chỉ của Việc (không phải Mốc), tính theo phân loại sau khi sửa
    const finalKind = dto.kind !== undefined ? dto.kind : existing.kind;
    this.assertBodyAndSteps(existing.type, finalKind, dto.body, dto.steps);

    // Cột tự đặt (QD-49): đặt vào cột thì trạng thái theo nhóm của cột; chỉ đổi trạng thái (tick, chọn ở khung chi tiết)
    // sang nhóm khác thì về cột đầu của nhóm mới (column_id = null)
    let columnPatch: { columnId?: string | null } = {};
    if (dto.columnId !== undefined) {
      if (existing.type !== ObjectType.TASK) throw new BadRequestException('Chỉ công việc mới đặt vào cột');
      if (dto.columnId === null) {
        columnPatch = { columnId: null };
      } else {
        const spaceId = existing.spaceObjects[0]?.spaceId;
        const column = spaceId ? await this.prisma.taskColumn.findFirst({ where: { id: dto.columnId, spaceId } }) : null;
        if (!column) throw new BadRequestException('Cột không thuộc Không gian của việc này');
        if (dto.status !== undefined && dto.status !== column.group) throw new BadRequestException('Trạng thái không khớp với nhóm của cột');
        dto = { ...dto, status: column.group };
        columnPatch = { columnId: column.id };
      }
    } else if (dto.status !== undefined && existing.type === ObjectType.TASK && dto.status !== existing.status) {
      columnPatch = { columnId: null };
    }

    // Kiểm tra ràng buộc thời gian sự kiện (SEC-06)
    const newStart = dto.startAt !== undefined ? (dto.startAt ? new Date(dto.startAt) : null) : existing.startAt;
    const newEnd = dto.endAt !== undefined ? (dto.endAt ? new Date(dto.endAt) : null) : existing.endAt;
    if (existing.type === ObjectType.EVENT && newStart && newEnd) {
      if (newEnd.getTime() <= newStart.getTime()) {
        throw new BadRequestException('Thời gian kết thúc phải sau thời gian bắt đầu');
      }
    }
    // Ngày bắt đầu của việc không được sau hạn (theo kết quả sau khi sửa)
    const newDue = dto.dueDate !== undefined ? (dto.dueDate ? new Date(dto.dueDate) : null) : existing.dueDate;
    if (existing.type === ObjectType.TASK && newStart && newDue && newStart.getTime() > newDue.getTime()) {
      throw new BadRequestException('Ngày bắt đầu phải trước hoặc cùng ngày với hạn');
    }

    if ((existing.type === ObjectType.NOTE || existing.type === ObjectType.REFERENCE) && dto.url !== undefined && dto.url) {
      try {
        new URL(dto.url);
      } catch {
        throw new BadRequestException('Đường dẫn URL không hợp lệ');
      }
    }

    // Luật lặp: kiểm tra theo kết quả sau khi sửa (luật mới + ngày mới)
    const finalRule = dto.recurrence !== undefined ? dto.recurrence : (existing.recurrence as unknown);
    const finalDate =
      existing.type === ObjectType.TASK
        ? dto.dueDate !== undefined ? dto.dueDate : existing.dueDate
        : dto.startAt !== undefined ? dto.startAt : existing.startAt;
    this.assertRecurrenceAllowed(existing.type, finalRule, finalDate);

    const normRule = (r: unknown) => {
      if (!r) return null;
      const x = r as { freq: string; interval: number; until?: string | null };
      return JSON.stringify({ freq: x.freq, interval: x.interval, until: x.until ? new Date(x.until).toISOString() : null });
    };
    const ruleChanged = dto.recurrence !== undefined && normRule(dto.recurrence) !== normRule(existing.recurrence);

    // BUG-06: Không cho đổi type và lifecycle qua API sửa thường
    await this.prisma.object.update({
      where: { id },
      data: {
        ...(dto.title !== undefined && { title: dto.title.trim() }),
        ...(dto.body !== undefined && existing.type === ObjectType.NOTE && { body: dto.body?.trim() || null }),
        // Việc thành Mốc thì không còn các bước
        ...(existing.type === ObjectType.TASK && finalKind !== ObjectKind.MILESTONE && dto.steps !== undefined && { steps: asJson(cleanSteps(dto.steps)) }),
        ...(existing.type === ObjectType.TASK && finalKind === ObjectKind.MILESTONE && { steps: asJson([]) }),
        // Chỉ Task có trạng thái; chỉ Task/Event có độ ưu tiên (khớp ràng buộc CHECK ở CSDL)
        ...(dto.status !== undefined && existing.type === ObjectType.TASK && { status: dto.status }),
        ...columnPatch,
        // Ghi lại thời điểm hoàn thành thật (phục vụ báo cáo tuần); mở lại việc thì xoá
        ...(dto.status !== undefined && existing.type === ObjectType.TASK && dto.status === TaskStatus.DONE && existing.status !== TaskStatus.DONE && { completedAt: new Date() }),
        ...(dto.status !== undefined && existing.type === ObjectType.TASK && dto.status !== TaskStatus.DONE && existing.status === TaskStatus.DONE && { completedAt: null }),
        ...(dto.priority !== undefined &&
          (existing.type === ObjectType.TASK || existing.type === ObjectType.EVENT) && { priority: dto.priority }),
        ...(dto.dueDate !== undefined && { dueDate: dto.dueDate ? new Date(dto.dueDate) : null }),
        ...(dto.startAt !== undefined && { startAt: dto.startAt ? new Date(dto.startAt) : null }),
        ...(dto.endAt !== undefined && { endAt: dto.endAt ? new Date(dto.endAt) : null }),
        ...(dto.url !== undefined && { url: dto.url?.trim() || null }),
        ...(dto.estimatedMinutes !== undefined && existing.type === ObjectType.TASK && { estimatedMinutes: dto.estimatedMinutes }),
        ...(dto.metadata !== undefined && { metadata: dto.metadata }),
        ...(dto.kind !== undefined && { kind: dto.kind }),
        // Chỉ ghi khi luật thật sự đổi — Drawer gửi lại nguyên luật mỗi lần lưu, không được làm "quên" việc đã sinh lần kế tiếp
        ...(ruleChanged && {
          recurrence: dto.recurrence === null ? Prisma.DbNull : (dto.recurrence as unknown as Prisma.InputJsonValue),
          recurrenceSpawned: false,
        }),
      },
    });

    // Task vừa xong/huỷ → dọn nhắc hạn
    if (
      existing.type === ObjectType.TASK &&
      (dto.status === TaskStatus.DONE || dto.status === TaskStatus.CANCELLED) &&
      existing.status !== dto.status
    ) {
      await this.notifications.onTaskFinished(ownerId, id);
    }

    // Task lặp lại vừa xong → sinh lần kế tiếp
    let spawnedId: string | null = null;
    if (existing.type === ObjectType.TASK && dto.status === TaskStatus.DONE && existing.status !== TaskStatus.DONE) {
      spawnedId = await this.recurrence.spawnNext(id);
    }

    // QD-53: lưu nội dung không còn tự nối [[Tiêu đề]] hay tự tạo thẻ ôn từ dòng `Hỏi :: Đáp` (liên kết chỉ do người dùng tự đặt)

    const result = await this.findAccessible(userId, id);
    return {
      ...result,
      ...(spawnedId && { nextOccurrenceId: spawnedId }),
    };
  }

  /** Vào Thùng rác hoặc khôi phục (lưu trữ từng mục đã bỏ 22/11; khôi phục luôn về bình thường). */
  async updateLifecycle(userId: string, id: string, action: 'TRASH' | 'RESTORE') {
    await this.findOne(userId, id);

    if (action === 'RESTORE') {
      const inDeleted = await this.prisma.spaceObject.findFirst({ where: { objectId: id, space: { deletedAt: { not: null } } }, select: { space: { select: { name: true } } } });
      if (inDeleted) throw new ConflictException(`Khôi phục Không gian «${inDeleted.space.name}» trước`);
    }

    const trash = action === 'TRASH';
    await this.prisma.object.update({
      where: { id },
      data: trash ? { lifecycle: ObjectLifecycle.TRASH, deletedAt: new Date() } : { lifecycle: ObjectLifecycle.ACTIVE, deletedAt: null },
    });

    if (trash) await this.notifications.clearPendingReminders(userId, id);

    return this.findOne(userId, id);
  }

  async remove(userId: string, id: string) {
    const existing = await this.findOne(userId, id);
    if (existing.lifecycle !== ObjectLifecycle.TRASH) {
      throw new BadRequestException('Chỉ có thể xoá vĩnh viễn mục đang nằm trong Thùng rác');
    }
    await this.prisma.object.delete({ where: { id } });
    return { message: 'Đã xoá mục thành công' };
  }

  /**
   * Chuyển mục sang một Không gian khác của mình (mỗi mục đúng một Không gian).
   * Mốc thuộc một Không gian (QD-46): chuyển một Mốc thì các việc trong mốc đi theo;
   * chuyển một việc đang thuộc mốc thì việc rời mốc đó (trả `leftMilestoneId` để giao diện hoàn tác được).
   */
  async attachToSpace(userId: string, spaceId: string, objectId: string) {
    const object = await this.prisma.object.findFirst({ where: { id: objectId, userId } });
    if (!object) throw new NotFoundException('Không tìm thấy mục');
    if (!(await this.access.spaceRole(userId, spaceId))) throw new NotFoundException('Không tìm thấy Không gian');

    const isMilestone = object.kind === ObjectKind.MILESTONE;
    const moving = [objectId];
    let leftMilestoneId: string | null = null;
    if (isMilestone) {
      const kids = await this.prisma.objectRelation.findMany({ where: { fromObjectId: objectId, relationType: RelationType.PARENT_OF }, select: { toObjectId: true } });
      moving.push(...kids.map((k) => k.toObjectId));
    } else {
      const parent = await this.prisma.objectRelation.findFirst({ where: { toObjectId: objectId, relationType: RelationType.PARENT_OF }, select: { id: true, fromObjectId: true } });
      if (parent) leftMilestoneId = parent.fromObjectId;
    }

    const from = await this.prisma.spaceObject.findFirst({ where: { objectId }, select: { spaceId: true } });
    await this.prisma.$transaction([
      this.prisma.spaceObject.deleteMany({ where: { objectId: { in: moving } } }),
      this.prisma.spaceObject.createMany({ data: moving.map((id) => ({ spaceId, objectId: id })) }),
      // Cột tự đặt thuộc Không gian cũ: sang chỗ mới thì về cột đầu của cùng nhóm (QD-49)
      this.prisma.object.updateMany({ where: { id: { in: moving } }, data: { columnId: null } }),
      // Vị trí trên Bản đồ thuộc bản đồ cũ: sang Không gian khác thì bỏ, bản đồ mới tự đặt (QD-59)
      ...(from?.spaceId !== spaceId ? [this.prisma.mapPosition.deleteMany({ where: { objectId: { in: moving } } })] : []),
      ...(leftMilestoneId
        ? [this.prisma.objectRelation.deleteMany({ where: { toObjectId: objectId, relationType: RelationType.PARENT_OF } })]
        : []),
    ]);

    return { ...(await this.findOne(userId, objectId)), leftMilestoneId, movedCount: moving.length };
  }

  /**
   * Tạo bản sao một mục (QD-47) ở Không gian `spaceId` (mặc định: Không gian hiện tại). Bản sao là mục riêng:
   * sửa bên này không đổi bên kia. Chép tên (cùng Không gian thì thêm «(bản sao)»), nội dung ghi chú, các bước (bỏ tick),
   * ưu tiên, ước lượng, hạn, giờ, link, lặp lại, phân loại; việc về «Cần làm». Mốc chỉ giữ khi chép trong cùng
   * Không gian. Không chép «Đang chờ», «Mục liên quan», thời gian đã ghi, thẻ ôn.
   */
  async copy(userId: string, id: string, spaceId?: string) {
    const src = await this.findOne(userId, id);
    if (src.lifecycle !== ObjectLifecycle.ACTIVE) throw new BadRequestException('Không tạo bản sao được cho mục đang ở Thùng rác');
    const fromSpaceId = src.spaceObjects[0]?.spaceId;
    const targetSpaceId = spaceId ?? fromSpaceId;
    const sameSpace = targetSpaceId === fromSpaceId;

    const dto: CreateObjectDto = {
      type: src.type,
      title: copyTitle(src.title, sameSpace),
      ...(src.type === ObjectType.NOTE && src.body && { body: uncheckSteps(src.body) ?? undefined }),
      ...(src.type === ObjectType.TASK && { steps: uncheckAll(src.steps) }),
      ...(src.type === ObjectType.TASK && { status: TaskStatus.TODO }),
      ...(src.priority && { priority: src.priority }),
      ...(src.dueDate && { dueDate: src.dueDate.toISOString() }),
      ...(src.startAt && { startAt: src.startAt.toISOString() }),
      ...(src.endAt && { endAt: src.endAt.toISOString() }),
      ...(src.url && { url: src.url }),
      ...(src.estimatedMinutes && { estimatedMinutes: src.estimatedMinutes }),
      ...(src.kind && { kind: src.kind }),
      ...(src.recurrence && { recurrence: src.recurrence as unknown as RecurrenceDto }),
      ...(targetSpaceId && { spaceId: targetSpaceId }),
    };
    const copy = await this.create(userId, dto);

    // Bộ thẻ (QD-66): sao chép cả các thẻ, lịch ôn bắt đầu lại; sang Không gian khác thì bỏ ghi chú nguồn (ở Không gian cũ)
    if (src.type === ObjectType.DECK) {
      const cards = await this.prisma.flashcard.findMany({
        where: { deckId: id, userId, deletedAt: null },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        select: { front: true, back: true, noteId: true },
      });
      const base = Date.now();
      if (cards.length > 0) {
        await this.prisma.flashcard.createMany({
          data: cards.map((c, i) => ({ userId, deckId: copy.id, front: c.front, back: c.back, noteId: sameSpace ? c.noteId : null, createdAt: new Date(base + i) })),
        });
      }
    }

    if (sameSpace && src.type === ObjectType.TASK && src.kind !== ObjectKind.MILESTONE) {
      const inMilestone = await this.prisma.objectRelation.findFirst({ where: { toObjectId: id, relationType: RelationType.PARENT_OF }, select: { fromObjectId: true } });
      if (inMilestone) {
        await this.prisma.objectRelation.create({ data: { fromObjectId: inMilestone.fromObjectId, toObjectId: copy.id, relationType: RelationType.PARENT_OF } });
      }
    }
    return copy;
  }

  async removeFromSpace(_userId: string, _spaceId: string, _objectId: string) {
    throw new BadRequestException('Mục phải thuộc một Không gian. Hãy chuyển sang Không gian khác.');
  }

  /** Luật lặp chỉ dùng cho Task (cần hạn chót) và Event (cần giờ bắt đầu). */
  private assertRecurrenceAllowed(type: ObjectType, rule: unknown, date: unknown) {
    if (!rule) return;
    if (type !== ObjectType.TASK && type !== ObjectType.EVENT) {
      throw new BadRequestException('Chỉ công việc và sự kiện mới lặp lại được');
    }
    if (!date) {
      throw new BadRequestException(
        type === ObjectType.TASK ? 'Cần đặt hạn chót để lặp lại công việc' : 'Cần đặt giờ bắt đầu để lặp lại sự kiện',
      );
    }
  }

  async emptyTrash(userId: string) {
    // Không gian đã xoá đi cùng mọi mục của chúng
    const purged = await this.spaces.purgeAllDeleted(userId);
    const where: Prisma.ObjectWhereInput = {
      userId,
      lifecycle: ObjectLifecycle.TRASH,
      NOT: { spaceObjects: { some: { space: { deletedAt: { not: null } } } } },
    };
    const { count } = await this.prisma.object.deleteMany({ where });
    const total = count + purged.items;
    return { message: `Đã dọn sạch ${total} mục trong Thùng rác`, count: total, spaces: purged.spaces };
  }

  /**
   * Thùng rác tự dọn (QD-36): Không gian đã xoá và mục nằm trong Thùng rác quá TRASH_KEEP_DAYS ngày thì xoá hẳn,
   * Nhận `now` để kiểm thử được. Trả về số Không gian và số mục đã xoá.
   */
  async purgeExpiredTrash(now: Date) {
    const cutoff = new Date(now.getTime() - TRASH_KEEP_DAYS * 24 * 3600 * 1000);
    const purged = await this.spaces.purgeDeletedBefore(cutoff);
    const { count } = await this.prisma.object.deleteMany({ where: { lifecycle: ObjectLifecycle.TRASH, deletedAt: { lt: cutoff } } });
    return { spaces: purged.spaces, items: count + purged.items };
  }

  /** 00:30 giờ Việt Nam mỗi ngày. */
  @Cron('30 0 * * *', { timeZone: 'Asia/Ho_Chi_Minh' })
  async scheduledTrashCleanup() {
    try {
      const r = await this.purgeExpiredTrash(new Date());
      if (r.items + r.spaces > 0) this.logger.log(`Thùng rác tự dọn: ${r.spaces} Không gian, ${r.items} mục`);
    } catch (e) {
      this.logger.error('Tự dọn Thùng rác thất bại', e instanceof Error ? e.stack : String(e));
    }
  }
}
