import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateObjectDto } from './dto/create-object.dto';
import { UpdateObjectDto } from './dto/update-object.dto';
import { QueryObjectsDto } from './dto/query-objects.dto';
import { KnowledgeService } from '../knowledge/knowledge.service';
import { NotificationsService } from '../notifications/notifications.service';
import { RecurrenceService } from '../recurrence/recurrence.service';
import { ReflectionContextService } from '../loop/reflection-context.service';
import { AttachmentsService } from '../attachments/attachments.service';
import { AccessService } from '../collab/access.service';
import { ActivityService } from '../collab/activity.service';
import { NOTIFICATION_TYPES } from '../notifications/notifications.service';
import { syncChecklistLine } from '../loop/spawn-text';
import { parseCards } from '../study/cards';
import { ObjectKind, ObjectLifecycle, ObjectType, TaskStatus, Priority, RelationType, ReflectPref } from '@prisma/client';
import { NOT_MILESTONE_OR_CLASS } from '../common/kinds';

/** Giới hạn cứng số mục trả về một lần (chống truy vấn quá nặng). */
export const MAX_PAGE_SIZE = 500;

/** Ma trận loại mục cho hai liên kết của vòng Tri–Hành (spec/02 §4). */
export function isLoopLinkAllowed(rel: RelationType, fromType: ObjectType, toType: ObjectType): boolean {
  if (rel === RelationType.SPAWNED_FROM) {
    return (fromType === ObjectType.TASK || fromType === ObjectType.EVENT) && (toType === ObjectType.NOTE || toType === ObjectType.REFERENCE);
  }
  if (rel === RelationType.LEARN_FOR) {
    return fromType === ObjectType.TASK && toType === ObjectType.TASK;
  }
  if (rel === RelationType.LEARNED_FROM) {
    return fromType === ObjectType.NOTE && (toType === ObjectType.TASK || toType === ObjectType.EVENT || toType === ObjectType.REFERENCE);
  }
  return true;
}

/** `kind` phải khớp loại mục (CHECK objects_kind_type); báo lỗi tiếng Việt thay vì lỗi CSDL. */
export function assertKindFits(type: ObjectType, kind: ObjectKind | null | undefined) {
  if (!kind) return;
  const ok =
    ((kind === ObjectKind.LEARNING || kind === ObjectKind.MILESTONE) && type === ObjectType.TASK) ||
    ((kind === ObjectKind.CLASS || kind === ObjectKind.EXAM) && type === ObjectType.EVENT);
  if (!ok) throw new BadRequestException('Phân loại này không dùng được cho loại mục đã chọn');
}

@Injectable()
export class ObjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly knowledge: KnowledgeService,
    private readonly notifications: NotificationsService,
    private readonly recurrence: RecurrenceService,
    private readonly reflectionCtx: ReflectionContextService,
    private readonly attachments: AttachmentsService,
    private readonly access: AccessService,
    private readonly activity: ActivityService,
  ) {}

  /**
   * `opts` dành cho vòng Tri–Hành: gán thêm nhiều Không gian và nối `SPAWNED_FROM` tới ghi chú nguồn
   * trong cùng transaction (spec/03 L2.3).
   */
  async create(
    userId: string,
    dto: CreateObjectDto,
    opts?: { spaceIds?: string[]; spawnedFrom?: { sourceId: string; label: string | null } },
  ) {
    const spaceIds = [...new Set([...(dto.spaceId ? [dto.spaceId] : []), ...(opts?.spaceIds ?? [])])];
    if (dto.kind === ObjectKind.CLASS) throw new BadRequestException('Buổi học chỉ tạo được từ Thời khoá biểu');
    assertKindFits(dto.type, dto.kind);
    if (dto.courseId) {
      // DR2: mục thuộc môn thì nằm trong Không gian của môn
      const course = await this.prisma.course.findUnique({ where: { id: dto.courseId }, select: { spaceId: true } });
      if (!course) throw new NotFoundException('Không tìm thấy môn học');
      if (!spaceIds.includes(course.spaceId)) spaceIds.push(course.spaceId);
    }
    if (spaceIds.length > 0) {
      // Chủ Không gian hoặc EDITOR của Không gian chung mới được tạo mục vào đó (VR5)
      const roles = await this.access.rolesIn(userId, spaceIds);
      const allowed = spaceIds.every((sid) => roles.get(sid) === 'OWNER' || roles.get(sid) === 'EDITOR');
      if (!allowed) {
        throw new NotFoundException('Không tìm thấy Không gian được chọn');
      }
    }
    this.assertReflectPrefAllowed(dto.type, dto.reflectPref);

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
    } else if (dto.type === ObjectType.REFERENCE) {
      if (!dto.url?.trim()) {
        throw new BadRequestException('Tài liệu tham khảo bắt buộc phải có đường dẫn URL');
      }
      try {
        new URL(dto.url);
      } catch {
        throw new BadRequestException('Đường dẫn URL không hợp lệ');
      }
    }

    this.assertRecurrenceAllowed(dto.type, dto.recurrence, dto.type === ObjectType.TASK ? dto.dueDate : dto.startAt);

    const defaultStatus = dto.type === ObjectType.TASK ? (dto.status ?? TaskStatus.TODO) : null;
    const defaultPriority =
      dto.type === ObjectType.TASK || dto.type === ObjectType.EVENT
        ? (dto.priority ?? Priority.MEDIUM)
        : null;

    // BUG-07: Đưa tạo Object và gán Space vào transaction
    const created = await this.prisma.$transaction(async (tx) => {
      const object = await tx.object.create({
        data: {
          userId,
          type: dto.type,
          title: dto.title.trim(),
          description: dto.description?.trim() || null,
          status: defaultStatus,
          priority: defaultPriority,
          dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
          startAt: dto.startAt ? new Date(dto.startAt) : null,
          endAt: dto.endAt ? new Date(dto.endAt) : null,
          url: dto.url?.trim() || null,
          estimatedMinutes: dto.type === ObjectType.TASK ? (dto.estimatedMinutes ?? null) : null,
          ...(dto.reflectPref && { reflectPref: dto.reflectPref }),
          ...(dto.recurrence && { recurrence: dto.recurrence as unknown as Prisma.InputJsonValue }),
          completedAt: defaultStatus === TaskStatus.DONE ? new Date() : null,
          metadata: dto.metadata ?? {},
          lifecycle: ObjectLifecycle.ACTIVE,
          ...(dto.kind && { kind: dto.kind }),
          ...(dto.courseId && { courseId: dto.courseId }),
        },
      });

      if (spaceIds.length > 0) {
        await tx.spaceObject.createMany({
          data: spaceIds.map((spaceId) => ({ spaceId, objectId: object.id })),
        });
      }

      if (opts?.spawnedFrom) {
        await tx.objectRelation.create({
          data: {
            fromObjectId: object.id,
            toObjectId: opts.spawnedFrom.sourceId,
            relationType: RelationType.SPAWNED_FROM,
            label: opts.spawnedFrom.label,
          },
        });
      }

      return object;
    });

    if (created.description) await this.knowledge.syncMentions(userId, created.id, created.description);
    if (spaceIds.length > 0) await this.activity.logForObject(userId, created.id, 'OBJECT_CREATED', { title: created.title, type: created.type });

    return this.findOne(userId, created.id);
  }

  /** Sửa dấu tick trong các ghi chú nguồn của một việc (chỉ khi khớp đúng một dòng). */
  private async syncSourceChecklists(taskId: string, done: boolean) {
    const links = await this.prisma.objectRelation.findMany({
      where: { fromObjectId: taskId, relationType: RelationType.SPAWNED_FROM, label: { not: null } },
      select: { label: true, toObject: { select: { id: true, description: true, type: true } } },
    });
    for (const l of links) {
      if (l.toObject.type !== ObjectType.NOTE) continue;
      const next = syncChecklistLine(l.toObject.description, l.label, done);
      if (next !== null) await this.prisma.object.update({ where: { id: l.toObject.id }, data: { description: next } });
    }
  }

  /** Thẻ ôn tự thêm/cập nhật khi lưu ghi chú. Việc XOÁ thẻ không tự làm (mất lịch sử ôn) — vẫn qua "Đồng bộ". */
  private async autoAddCards(userId: string, noteId: string, description: string | null | undefined) {
    const parsed = parseCards(description);
    if (parsed.length === 0) return;
    const existing = await this.prisma.flashcard.findMany({ where: { objectId: noteId, userId }, select: { id: true, front: true, back: true } });
    const byFront = new Map(existing.map((c) => [c.front, c]));
    const ops = [
      ...parsed.filter((p) => !byFront.has(p.front)).map((p) => this.prisma.flashcard.create({ data: { userId, objectId: noteId, front: p.front, back: p.back } })),
      ...parsed.filter((p) => byFront.has(p.front) && byFront.get(p.front)!.back !== p.back).map((p) => this.prisma.flashcard.update({ where: { id: byFront.get(p.front)!.id }, data: { back: p.back } })),
    ];
    if (ops.length) await this.prisma.$transaction(ops);
  }

  /** Chỉ Việc và Sự kiện có tuỳ chọn nhắc đúc kết khác AUTO (khớp CHECK objects_reflect_pref_type). */
  private assertReflectPrefAllowed(type: ObjectType, pref?: ReflectPref) {
    if (pref && pref !== ReflectPref.AUTO && type !== ObjectType.TASK && type !== ObjectType.EVENT) {
      throw new BadRequestException('Chỉ Việc và Sự kiện có tuỳ chọn nhắc đúc kết');
    }
  }

  /** `sharedSpace`: đang xem một Không gian mà người dùng là thành viên → thấy cả mục của người khác trong đó (VR1). */
  private buildWhere(userId: string, query: QueryObjectsDto, sharedSpace = false): Prisma.ObjectWhereInput {
    const assignedToMe = query.assignedToMe === true || query.assignedToMe === 'true';
    return {
      ...(assignedToMe ? { assigneeId: userId } : sharedSpace ? {} : { userId }),
      deletedAt: query.lifecycle === ObjectLifecycle.TRASH ? { not: null } : null,
      ...(query.lifecycle ? { lifecycle: query.lifecycle } : { lifecycle: ObjectLifecycle.ACTIVE }),
      ...(query.type && { type: query.type }),
      ...(query.kind && { kind: query.kind }),
      ...(query.courseId && { courseId: query.courseId }),
      ...(query.plain === true || query.plain === 'true' ? NOT_MILESTONE_OR_CLASS : {}),
      ...(query.spawned === true || query.spawned === 'true' ? { outgoingRel: { some: { relationType: RelationType.SPAWNED_FROM } } } : {}),
      ...(query.status && { status: query.status }),
      ...(query.priority && { priority: query.priority }),
      ...(query.spaceId && {
        spaceObjects: {
          some: { spaceId: query.spaceId },
        },
      }),
      ...(query.unassigned === true || query.unassigned === 'true'
        ? {
            spaceObjects: {
              none: {},
            },
          }
        : {}),
      ...(query.search && {
        OR: [
          { title: { contains: query.search, mode: 'insensitive' } },
          { description: { contains: query.search, mode: 'insensitive' } },
        ],
      }),
    };
  }

  /** Tổng số mục khớp bộ lọc (không tính giới hạn) — trả qua header X-Total-Count. */
  /** Có đang xem một Không gian mình có vai trò (chủ hoặc thành viên) — chỉ với mục đang hoạt động. */
  private async isSharedView(userId: string, query: QueryObjectsDto): Promise<boolean> {
    if (query.lifecycle && query.lifecycle !== ObjectLifecycle.ACTIVE) return false;
    const sid = await this.access.resolveSpace(query.spaceId, query.courseId);
    if (!sid) return false;
    return (await this.access.spaceRole(userId, sid)) !== null;
  }

  async countAll(userId: string, query: QueryObjectsDto) {
    return this.prisma.object.count({ where: this.buildWhere(userId, query, await this.isSharedView(userId, query)) });
  }

  async findAll(userId: string, query: QueryObjectsDto) {
    const rows = await this.findAllRaw(userId, query);
    return this.redactSpaces(userId, rows);
  }

  private async findAllRaw(userId: string, query: QueryObjectsDto) {
    return this.prisma.object.findMany({
      where: this.buildWhere(userId, query, await this.isSharedView(userId, query)),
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
        user: { select: { id: true, fullName: true } },
        assignee: { select: { id: true, fullName: true } },
        course: { select: { id: true, name: true } },
      },
    });
  }

  /** VR2: với mục của người khác, chỉ hiện các Không gian mà mình có vai trò (Không gian riêng của họ bị ẩn). */
  private async redactSpaces<T extends { userId: string; spaceObjects: { spaceId: string }[] }>(viewerId: string, rows: T[]): Promise<T[]> {
    const foreign = rows.filter((o) => o.userId !== viewerId);
    if (foreign.length === 0) return rows;
    const roles = await this.access.rolesIn(viewerId, [...new Set(foreign.flatMap((o) => o.spaceObjects.map((x) => x.spaceId)))]);
    return rows.map((o) => (o.userId === viewerId ? o : { ...o, spaceObjects: o.spaceObjects.filter((x) => roles.has(x.spaceId)) }));
  }

  /** Chi tiết một mục cho người có quyền xem (chủ, hoặc thành viên Không gian chung chứa mục). */
  async findAccessible(userId: string, id: string) {
    const acc = await this.access.objectAccess(userId, id);
    if (!acc) throw new NotFoundException('Không tìm thấy mục được yêu cầu');
    const object = await this.prisma.object.findUniqueOrThrow({
      where: { id },
      include: {
        spaceObjects: { include: { space: { select: { id: true, name: true, icon: true, color: true } } } },
        user: { select: { id: true, fullName: true } },
        assignee: { select: { id: true, fullName: true } },
        course: { select: { id: true, name: true } },
      },
    });
    const [safe] = await this.redactSpaces(userId, [object]);
    return { ...safe, isOwner: acc.isOwner, canEdit: acc.canEdit };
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
        course: { select: { id: true, name: true } },
      },
    });

    if (!object) {
      throw new NotFoundException('Không tìm thấy mục được yêu cầu');
    }

    return object;
  }

  async update(userId: string, id: string, dto: UpdateObjectDto) {
    // C1: chủ mục, hoặc OWNER/EDITOR của Không gian chung chứa mục, được sửa (VR3)
    const acc = await this.access.objectAccess(userId, id);
    if (!acc) throw new NotFoundException('Không tìm thấy mục được yêu cầu');
    if (!acc.canEdit) throw new ForbiddenException('Bạn chỉ có quyền xem mục này');
    const isOwner = acc.isOwner;
    const ownerId = acc.object.userId;
    // Luật lặp và nhắc đúc kết là phần riêng của chủ mục (VR7)
    if (!isOwner) dto = { ...dto, recurrence: undefined, reflectPref: undefined };
    const existing = await this.findOne(ownerId, id);

    if (dto.assigneeId !== undefined && existing.type !== ObjectType.TASK) {
      throw new BadRequestException('Chỉ Việc mới giao được cho người khác');
    }
    if (dto.assigneeId) {
      const ok = await this.access.isMemberOfAnyOf(dto.assigneeId, existing.spaceObjects.map((s) => s.spaceId));
      if (!ok) throw new BadRequestException('Người được giao phải là thành viên của Không gian chứa việc này');
    }

    // spec/10: phân loại và môn học
    if (dto.kind !== undefined) {
      if ((dto.kind === ObjectKind.CLASS) !== (existing.kind === ObjectKind.CLASS) || existing.kind === ObjectKind.CLASS) {
        if (dto.kind !== existing.kind) throw new BadRequestException('Buổi học chỉ đổi qua Thời khoá biểu');
      }
      assertKindFits(existing.type, dto.kind);
    }
    let courseSpaceToAdd: string | null = null;
    if (dto.courseId) {
      const course = await this.prisma.course.findUnique({ where: { id: dto.courseId }, select: { spaceId: true } });
      if (!course) throw new NotFoundException('Không tìm thấy môn học');
      const role = (await this.access.rolesIn(userId, [course.spaceId])).get(course.spaceId);
      if (role !== 'OWNER' && role !== 'EDITOR') throw new NotFoundException('Không tìm thấy môn học');
      if (!existing.spaceObjects.some((s) => s.spaceId === course.spaceId)) courseSpaceToAdd = course.spaceId;
    }

    // Kiểm tra ràng buộc thời gian sự kiện (SEC-06)
    const newStart = dto.startAt !== undefined ? (dto.startAt ? new Date(dto.startAt) : null) : existing.startAt;
    const newEnd = dto.endAt !== undefined ? (dto.endAt ? new Date(dto.endAt) : null) : existing.endAt;
    if (existing.type === ObjectType.EVENT && newStart && newEnd) {
      if (newEnd.getTime() <= newStart.getTime()) {
        throw new BadRequestException('Thời gian kết thúc phải sau thời gian bắt đầu');
      }
    }

    if (existing.type === ObjectType.REFERENCE && dto.url !== undefined && dto.url) {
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
    this.assertReflectPrefAllowed(existing.type, dto.reflectPref);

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
        ...(dto.description !== undefined && { description: dto.description?.trim() || null }),
        // Chỉ Task có trạng thái; chỉ Task/Event có độ ưu tiên (khớp ràng buộc CHECK ở CSDL)
        ...(dto.status !== undefined && existing.type === ObjectType.TASK && { status: dto.status }),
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
        ...(dto.assigneeId !== undefined && { assigneeId: dto.assigneeId }),
        ...(dto.kind !== undefined && { kind: dto.kind }),
        ...(dto.courseId !== undefined && { courseId: dto.courseId }),
        ...(dto.reflectPref !== undefined && (existing.type === ObjectType.TASK || existing.type === ObjectType.EVENT) && { reflectPref: dto.reflectPref }),
        // Chỉ ghi khi luật thật sự đổi — Drawer gửi lại nguyên luật mỗi lần lưu, không được làm "quên" việc đã sinh lần kế tiếp
        ...(ruleChanged && {
          recurrence: dto.recurrence === null ? Prisma.DbNull : (dto.recurrence as unknown as Prisma.InputJsonValue),
          recurrenceSpawned: false,
        }),
      },
    });

    if (courseSpaceToAdd) {
      await this.prisma.spaceObject.upsert({
        where: { spaceId_objectId: { spaceId: courseSpaceToAdd, objectId: id } },
        update: {},
        create: { spaceId: courseSpaceToAdd, objectId: id },
      });
    }

    // Task vừa xong/huỷ → dọn nhắc hạn và báo các việc được mở khoá
    if (
      existing.type === ObjectType.TASK &&
      (dto.status === TaskStatus.DONE || dto.status === TaskStatus.CANCELLED) &&
      existing.status !== dto.status
    ) {
      await this.notifications.onTaskFinished(ownerId, id);
    }

    // C1: nhật ký hoạt động + báo người được giao (chỉ có tác dụng ở Không gian chung)
    if (dto.status !== undefined && existing.type === ObjectType.TASK && dto.status !== existing.status) {
      await this.activity.logForObject(userId, id, 'STATUS_CHANGED', { title: existing.title, from: existing.status, to: dto.status });
    }
    if (dto.assigneeId !== undefined && dto.assigneeId !== existing.assigneeId) {
      await this.activity.logForObject(userId, id, 'ASSIGNED', { title: existing.title, assigneeId: dto.assigneeId });
      if (dto.assigneeId && dto.assigneeId !== userId) {
        const me = await this.prisma.user.findUnique({ where: { id: userId }, select: { fullName: true } });
        await this.notifications.createOnce({
          userId: dto.assigneeId,
          objectId: id,
          type: NOTIFICATION_TYPES.ASSIGNED,
          title: 'Bạn được giao một việc',
          message: `${me?.fullName ?? 'Một thành viên'} giao cho bạn «${existing.title}».`,
          dedupeKey: `ASSIGNED:${id}:${dto.assigneeId}:${Date.now()}`,
        });
      }
    }

    // Task lặp lại vừa xong → sinh lần kế tiếp
    let spawnedId: string | null = null;
    if (existing.type === ObjectType.TASK && dto.status === TaskStatus.DONE && existing.status !== TaskStatus.DONE) {
      spawnedId = await this.recurrence.spawnNext(id);
    }

    // A1b: việc sinh từ dòng `- [ ] …` của ghi chú xong/mở lại → tick/bỏ tick đúng dòng đó
    if (existing.type === ObjectType.TASK && dto.status !== undefined && (dto.status === TaskStatus.DONE) !== (existing.status === TaskStatus.DONE)) {
      await this.syncSourceChecklists(id, dto.status === TaskStatus.DONE);
    }

    // Nội dung đổi → đồng bộ liên kết tự động từ [[Tiêu đề]] và thẻ ôn từ dòng `Hỏi :: Đáp`
    if (dto.description !== undefined) {
      if (existing.type === ObjectType.NOTE) await this.autoAddCards(ownerId, id, dto.description);
      await this.knowledge.syncMentions(ownerId, id, dto.description?.trim() || null);
    }

    // Dời hạn muộn hơn: cảnh báo các việc đang chờ việc này mà hạn của chúng sẽ bị vượt qua
    let planningWarnings: { id: string; title: string; dueDate: Date | null }[] = [];
    if (existing.type === ObjectType.TASK && dto.dueDate) {
      const newDue = new Date(dto.dueDate);
      if (!existing.dueDate || newDue.getTime() > existing.dueDate.getTime()) {
        planningWarnings = await this.findDelayConflicts(ownerId, id, newDue);
      }
    }

    // Vòng Tri–Hành: Việc vừa chuyển sang Xong và đáng đúc kết → trả kèm khung hỏi
    let reflection: Awaited<ReturnType<ReflectionContextService['promptFor']>> = null;
    // (chỉ chủ mục mới được hỏi: bài học là phần cá nhân — VR7)
    if (isOwner && existing.type === ObjectType.TASK && dto.status === TaskStatus.DONE && existing.status !== TaskStatus.DONE) {
      reflection = await this.reflectionCtx.promptFor(userId, id);
    }

    const result = await this.findAccessible(userId, id);
    return {
      ...result,
      ...(spawnedId && { nextOccurrenceId: spawnedId }),
      ...(planningWarnings.length > 0 && { planningWarnings }),
      ...(reflection && { reflection }),
    };
  }

  async updateLifecycle(userId: string, id: string, action: 'ARCHIVE' | 'TRASH' | 'RESTORE') {
    const existing = await this.findOne(userId, id);

    let lifecycle: ObjectLifecycle = ObjectLifecycle.ACTIVE;
    let archivedAt: Date | null | undefined = null;
    let deletedAt: Date | null = null;

    if (action === 'TRASH') {
      lifecycle = ObjectLifecycle.TRASH;
      deletedAt = new Date();
      archivedAt = undefined; // giữ nguyên để khôi phục về đúng trạng thái trước đó
    } else if (action === 'ARCHIVE') {
      lifecycle = ObjectLifecycle.ARCHIVED;
      archivedAt = new Date();
    } else if (action === 'RESTORE') {
      // Từ Thùng rác: nếu trước đó đã Lưu trữ thì quay về Lưu trữ, ngược lại về ACTIVE
      if (existing.lifecycle === ObjectLifecycle.TRASH && existing.archivedAt) {
        lifecycle = ObjectLifecycle.ARCHIVED;
        archivedAt = existing.archivedAt;
      }
    }

    await this.prisma.object.update({
      where: { id },
      data: { lifecycle, deletedAt, ...(archivedAt !== undefined && { archivedAt }) },
    });

    if (action === 'TRASH' || action === 'ARCHIVE') {
      await this.notifications.clearPendingReminders(userId, id);
    }

    return this.findOne(userId, id);
  }

  async remove(userId: string, id: string) {
    const existing = await this.findOne(userId, id);
    if (existing.lifecycle !== ObjectLifecycle.TRASH) {
      throw new BadRequestException('Chỉ có thể xoá vĩnh viễn mục đang nằm trong Thùng rác');
    }
    const fileKeys = await this.attachments.keysOfObjects({ objectIds: [id] });
    await this.prisma.object.delete({ where: { id } });
    await this.attachments.removeFiles(fileKeys); // tệp đính kèm xoá sau khi CSDL đã commit
    return { message: 'Đã xoá mục thành công' };
  }

  async attachToSpace(userId: string, spaceId: string, objectId: string) {
    const [space, object] = await Promise.all([
      this.prisma.space.findFirst({ where: { id: spaceId, userId } }),
      this.prisma.object.findFirst({ where: { id: objectId, userId } }),
    ]);

    if (!space) throw new NotFoundException('Không tìm thấy Không gian');
    if (!object) throw new NotFoundException('Không tìm thấy mục');

    await this.prisma.spaceObject.upsert({
      where: { spaceId_objectId: { spaceId, objectId } },
      update: {},
      create: { spaceId, objectId },
    });

    return this.findOne(userId, objectId);
  }

  async removeFromSpace(userId: string, spaceId: string, objectId: string) {
    const spaceObject = await this.prisma.spaceObject.findFirst({
      where: {
        spaceId,
        objectId,
        space: { userId },
      },
    });

    if (!spaceObject) {
      throw new NotFoundException('Mục không nằm trong Không gian này');
    }

    await this.prisma.$transaction([
      this.prisma.spaceObject.delete({ where: { spaceId_objectId: { spaceId, objectId } } }),
      // DR3: gỡ khỏi Không gian của môn thì cũng rời môn
      this.prisma.object.updateMany({ where: { id: objectId, course: { spaceId } }, data: { courseId: null } }),
    ]);

    return { message: 'Đã gỡ mục khỏi Không gian' };
  }

  async convertType(userId: string, id: string, targetType: ObjectType) {
    const existing = await this.findOne(userId, id);
    if (existing.type === targetType) {
      return existing;
    }

    let nextStatus: TaskStatus | null = null;
    let nextPriority: Priority | null = null;
    let nextDueDate: Date | null = null;
    let nextStartAt: Date | null = null;
    let nextEndAt: Date | null = null;
    let nextUrl: string | null = null;

    if (targetType === ObjectType.TASK) {
      nextStatus = existing.status || TaskStatus.TODO;
      nextPriority = existing.priority || Priority.MEDIUM;
      nextDueDate = existing.dueDate || existing.startAt || null;
    } else if (targetType === ObjectType.EVENT) {
      nextPriority = existing.priority || Priority.MEDIUM;
      const baseDate = existing.dueDate || existing.startAt || new Date();
      nextStartAt = baseDate;
      nextEndAt = existing.endAt || new Date(baseDate.getTime() + 60 * 60 * 1000);
    } else if (targetType === ObjectType.REFERENCE) {
      nextUrl = existing.url || null;
    }

    // Liên kết vòng lặp không còn hợp lệ theo loại mới thì gỡ (spec/02 §8)
    const loopLinks = await this.prisma.objectRelation.findMany({
      where: {
        relationType: { in: [RelationType.SPAWNED_FROM, RelationType.LEARNED_FROM] },
        OR: [{ fromObjectId: id }, { toObjectId: id }],
      },
      select: { id: true, relationType: true, fromObjectId: true, fromObject: { select: { type: true } }, toObject: { select: { type: true } } },
    });
    const staleIds = loopLinks
      .filter((r) => {
        const fromType = r.fromObjectId === id ? targetType : r.fromObject.type;
        const toType = r.fromObjectId === id ? r.toObject.type : targetType;
        return !isLoopLinkAllowed(r.relationType, fromType, toType);
      })
      .map((r) => r.id);
    if (staleIds.length > 0) {
      await this.prisma.objectRelation.deleteMany({ where: { id: { in: staleIds } } });
    }

    await this.prisma.object.update({
      where: { id },
      data: {
        type: targetType,
        ...(targetType !== ObjectType.TASK && targetType !== ObjectType.EVENT && { reflectPref: ReflectPref.AUTO }),
        status: nextStatus,
        priority: nextPriority,
        dueDate: nextDueDate,
        startAt: nextStartAt,
        endAt: nextEndAt,
        url: nextUrl,
        ...(targetType !== ObjectType.TASK && { estimatedMinutes: null }),
        recurrence: Prisma.DbNull,
        recurrenceSpawned: false,
        completedAt: null,
        kind: null, // DR6: phân loại gắn với loại mục cũ
        seriesId: null,
      },
    });

    const converted = await this.findOne(userId, id);
    return { ...converted, removedLoopLinks: staleIds.length };
  }

  /** Các việc chưa xong đang chờ `taskId` (DEPENDS_ON) mà hạn của chúng sớm hơn hoặc bằng hạn mới của `taskId`. */
  async findDelayConflicts(userId: string, taskId: string, newDue: Date) {
    const rels = await this.prisma.objectRelation.findMany({
      where: {
        relationType: 'DEPENDS_ON',
        toObjectId: taskId,
        fromObject: {
          userId,
          type: ObjectType.TASK,
          lifecycle: ObjectLifecycle.ACTIVE,
          deletedAt: null,
          status: { notIn: [TaskStatus.DONE, TaskStatus.CANCELLED] },
          dueDate: { not: null, lte: newDue },
        },
      },
      select: { fromObject: { select: { id: true, title: true, dueDate: true } } },
    });
    return rels.map((r) => r.fromObject);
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
    const fileKeys = await this.attachments.keysOfObjects({ trashedOf: userId });
    const { count } = await this.prisma.object.deleteMany({
      where: {
        userId,
        lifecycle: ObjectLifecycle.TRASH,
      },
    });
    await this.attachments.removeFiles(fileKeys);
    return { message: `Đã dọn sạch ${count} mục trong Thùng rác`, count };
  }
}
