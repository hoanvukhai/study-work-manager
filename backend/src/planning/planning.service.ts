import { BadRequestException, Injectable } from '@nestjs/common';
import { ObjectLifecycle, ObjectType, Priority, RelationType, TaskStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { NOT_MILESTONE } from '../common/kinds';
import { buildOverview, PlanOverview, PlanTask } from './scoring';
import { ObjectsService } from '../object/objects.service';
import { CreateObjectDto } from '../object/dto/create-object.dto';
import { parseQuickAdd } from './quick-add';
import { planBlocks } from './schedule';

@Injectable()
export class PlanningService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly objects: ObjectsService,
  ) {}

  /** A8: phân tích câu thường thành việc (xem trước, không lưu). */
  async quickAddPreview(userId: string, text: string, now: Date = new Date()) {
    const spaces = await this.prisma.space.findMany({ where: { userId, archivedAt: null, deletedAt: null }, select: { id: true, name: true }, orderBy: { createdAt: 'asc' } });
    return parseQuickAdd(text, now, spaces);
  }

  /** A8: phân tích rồi tạo việc luôn. */
  async quickAdd(userId: string, text: string, now: Date = new Date()) {
    const parsed = await this.quickAddPreview(userId, text, now);
    if (!parsed.title) throw new BadRequestException('Hãy nhập tên việc (ngoài ngày, giờ, ưu tiên…)');
    const dto = {
      type: ObjectType.TASK,
      title: parsed.title,
      ...(parsed.dueDate && { dueDate: parsed.dueDate }),
      ...(parsed.priority && { priority: parsed.priority }),
      ...(parsed.estimatedMinutes && { estimatedMinutes: parsed.estimatedMinutes }),
      ...(parsed.spaceId && { spaceId: parsed.spaceId }),
    } as CreateObjectDto;
    const created = await this.objects.create(userId, dto);
    return { ...created, parsed };
  }

  /** Gợi ý "Hôm nay làm gì?", việc đang bị chặn và mức tải 7 ngày tới của người dùng. */
  async getOverview(userId: string, now: Date = new Date()) {
    const tasks = await this.prisma.object.findMany({
      where: {
        userId,
        type: ObjectType.TASK,
        lifecycle: ObjectLifecycle.ACTIVE,
        deletedAt: null,
        status: { notIn: [TaskStatus.DONE, TaskStatus.CANCELLED] },
        ...NOT_MILESTONE,
      },
      select: {
        id: true,
        title: true,
        status: true,
        priority: true,
        dueDate: true,
        estimatedMinutes: true,
      },
    });

    const ids = tasks.map((t) => t.id);
    const deps = ids.length
      ? await this.prisma.objectRelation.findMany({
          where: {
            relationType: RelationType.DEPENDS_ON,
            fromObjectId: { in: ids },
            toObjectId: { in: ids },
          },
          select: { fromObjectId: true, toObjectId: true },
        })
      : [];

    const byId = new Map(tasks.map((t) => [t.id, t]));
    const blockedBy = new Map<string, { id: string; title: string }[]>();
    const unblocks = new Map<string, number>();
    for (const d of deps) {
      // d.from phụ thuộc d.to: d.to là tiền đề chưa xong (vì nó nằm trong tập việc chưa xong)
      const prereq = byId.get(d.toObjectId)!;
      const list = blockedBy.get(d.fromObjectId) ?? [];
      list.push({ id: prereq.id, title: prereq.title });
      blockedBy.set(d.fromObjectId, list);
      unblocks.set(d.toObjectId, (unblocks.get(d.toObjectId) ?? 0) + 1);
    }

    const planTasks: PlanTask[] = tasks.map((t) => ({
      id: t.id,
      title: t.title,
      status: t.status,
      priority: t.priority,
      dueDate: t.dueDate,
      estimatedMinutes: t.estimatedMinutes,
      blockedBy: blockedBy.get(t.id) ?? [],
      unblocksCount: unblocks.get(t.id) ?? 0,
    }));

    const overview = buildOverview(planTasks, now);
    // Mỗi gợi ý kèm Không gian của việc (Trang chủ hiện chip tên Không gian)
    const placed = overview.suggestions.length
      ? await this.prisma.spaceObject.findMany({
          where: { objectId: { in: overview.suggestions.map((x) => x.id) } },
          select: { objectId: true, space: { select: { id: true, name: true, icon: true } } },
        })
      : [];
    const spaceOf = new Map(placed.map((p) => [p.objectId, p.space]));
    return { ...overview, suggestions: overview.suggestions.map((x) => ({ ...x, space: spaceOf.get(x.id) ?? null })) };
  }

  /**
   * B4: gợi ý khung giờ làm cho các việc có ước lượng (chưa xong, không bị chặn, chưa có khối giờ).
   * Thứ tự: hạn chót gần trước, rồi ưu tiên cao trước.
   */
  async scheduleSuggestions(userId: string, opts: { days?: number; dayStart?: string; dayEnd?: string; spaceId?: string } = {}, now: Date = new Date()) {
    const days = opts.days ?? 7;
    const toMin = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
    const dayStartMin = toMin(opts.dayStart ?? '08:00');
    const dayEndMin = toMin(opts.dayEnd ?? '22:00');
    if (dayEndMin - dayStartMin < 25) throw new BadRequestException('Khoảng giờ làm việc quá ngắn');
    const horizon = new Date(now.getTime() + (days + 1) * 24 * 3600 * 1000);

    const [tasks, events, blockedRows] = await Promise.all([
      this.prisma.object.findMany({
        where: { userId, type: ObjectType.TASK, lifecycle: ObjectLifecycle.ACTIVE, deletedAt: null, status: { notIn: [TaskStatus.DONE, TaskStatus.CANCELLED] }, estimatedMinutes: { not: null }, ...NOT_MILESTONE, ...(opts.spaceId && { spaceObjects: { some: { spaceId: opts.spaceId } } }) },
        select: { id: true, title: true, estimatedMinutes: true, dueDate: true, priority: true },
      }),
      this.prisma.object.findMany({
        where: { userId, type: ObjectType.EVENT, lifecycle: ObjectLifecycle.ACTIVE, deletedAt: null, startAt: { lte: horizon }, OR: [{ endAt: { gte: now } }, { endAt: null, startAt: { gte: new Date(now.getTime() - 3600000) } }] },
        select: { startAt: true, endAt: true, metadata: true },
      }),
      this.prisma.objectRelation.findMany({
        where: { relationType: RelationType.DEPENDS_ON, fromObject: { userId }, toObject: { status: { notIn: [TaskStatus.DONE, TaskStatus.CANCELLED] }, lifecycle: ObjectLifecycle.ACTIVE, deletedAt: null } },
        select: { fromObjectId: true },
      }),
    ]);

    const blocked = new Set(blockedRows.map((r) => r.fromObjectId));
    const scheduled = new Set(events.map((e) => (e.metadata as { blockFor?: string } | null)?.blockFor).filter((x): x is string => !!x));
    const rank = { URGENT: 4, HIGH: 3, MEDIUM: 2, LOW: 1 } as Record<Priority, number>;
    const candidates = tasks
      .filter((t) => !blocked.has(t.id) && !scheduled.has(t.id) && (t.estimatedMinutes ?? 0) > 0)
      .sort((a, b) => (a.dueDate?.getTime() ?? Infinity) - (b.dueDate?.getTime() ?? Infinity) || (rank[b.priority ?? 'MEDIUM'] - rank[a.priority ?? 'MEDIUM']))
      .map((t) => ({ id: t.id, title: t.title, estimatedMinutes: t.estimatedMinutes as number, dueDate: t.dueDate }));

    const busy = events
      .filter((e) => e.startAt)
      .map((e) => ({ start: e.startAt!.getTime(), end: (e.endAt ?? new Date(e.startAt!.getTime() + 3600000)).getTime() }));

    const plan = planBlocks(candidates, busy, { now, days, dayStartMin, dayEndMin });
    const titles = new Map(candidates.map((c) => [c.id, c.title]));
    return {
      blocks: plan.blocks.map((b) => ({ ...b, title: titles.get(b.taskId) ?? '' })),
      unplaced: plan.unplaced.map((u) => ({ ...u, title: titles.get(u.taskId) ?? '' })),
    };
  }

  /** B4: nhận các khối gợi ý → tạo Sự kiện "⏱ {việc}" nối với việc, cùng Không gian. */
  async acceptBlocks(userId: string, blocks: { taskId: string; start: string; end: string }[]) {
    const ids = [...new Set(blocks.map((b) => b.taskId))];
    const tasks = await this.prisma.object.findMany({
      where: { id: { in: ids }, userId, type: ObjectType.TASK, lifecycle: ObjectLifecycle.ACTIVE, deletedAt: null },
      select: { id: true, title: true, spaceObjects: { select: { spaceId: true } } },
    });
    if (tasks.length !== ids.length) throw new BadRequestException('Có việc không tồn tại hoặc không phải của bạn');
    for (const b of blocks) {
      if (new Date(b.end).getTime() <= new Date(b.start).getTime()) throw new BadRequestException('Giờ kết thúc phải sau giờ bắt đầu');
    }
    const byId = new Map(tasks.map((t) => [t.id, t]));
    const created = await this.prisma.$transaction(async (tx) => {
      const out: { id: string; taskId: string }[] = [];
      for (const b of blocks) {
        const t = byId.get(b.taskId)!;
        const ev = await tx.object.create({
          data: { userId, type: ObjectType.EVENT, title: `⏱ ${t.title}`.slice(0, 255), startAt: new Date(b.start), endAt: new Date(b.end), priority: Priority.MEDIUM, lifecycle: ObjectLifecycle.ACTIVE, metadata: { blockFor: t.id } },
        });
        if (t.spaceObjects.length) await tx.spaceObject.createMany({ data: t.spaceObjects.map((s) => ({ spaceId: s.spaceId, objectId: ev.id })) });
        await tx.objectRelation.create({ data: { fromObjectId: ev.id, toObjectId: t.id, relationType: RelationType.RELATES_TO } });
        out.push({ id: ev.id, taskId: t.id });
      }
      return out;
    });
    return { created };
  }
}
