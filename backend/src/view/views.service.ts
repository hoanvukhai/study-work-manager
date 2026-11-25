import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ObjectType, TaskStatus, ObjectLifecycle, ObjectKind, Prisma } from '@prisma/client';
import { AccessService } from '../access/access.service';
import { NOT_MILESTONE } from '../common/kinds';
import { ObjectsService } from '../object/objects.service';
import { isValidRule, occurrencesBetween } from '../recurrence/recurrence';
import { MoveCardDto } from './dto/move-card.dto';
import { computeRank, renumber } from './rank';

const spaceSelect = {
  id: true,
  name: true,
  icon: true,
  color: true,
};

@Injectable()
export class ViewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly objects: ObjectsService,
    private readonly access: AccessService,
  ) {}

  async getKanban(userId: string, spaceId?: string) {
    const sid = spaceId;
    const where: Prisma.ObjectWhereInput = {
      userId,
      type: ObjectType.TASK,
      lifecycle: ObjectLifecycle.ACTIVE,
      deletedAt: null,
      ...NOT_MILESTONE,
      ...(sid && { spaceObjects: { some: { spaceId: sid } } }),
    };

    const rows = await this.prisma.object.findMany({
      where,
      // Thẻ đã được kéo thả có thứ hạng riêng (tăng dần); thẻ chưa sắp xếp theo ưu tiên rồi ngày tạo, nằm sau
      orderBy: [{ boardRank: { sort: 'asc', nulls: 'last' } }, { priority: 'desc' }, { createdAt: 'desc' }],
      include: {
        spaceObjects: {
          include: { space: { select: spaceSelect } },
        },
      },
    });

    const tasks = rows;
    const todo = tasks.filter(t => t.status === TaskStatus.TODO);
    const inProgress = tasks.filter(t => t.status === TaskStatus.IN_PROGRESS);
    const done = tasks.filter(t => t.status === TaskStatus.DONE);
    const cancelled = tasks.filter(t => t.status === TaskStatus.CANCELLED);

    return {
      todo,
      inProgress,
      done,
      cancelled,
      counts: {
        todo: todo.length,
        inProgress: inProgress.length,
        done: done.length,
        cancelled: cancelled.length,
        total: tasks.length,
      },
    };
  }

  async getCalendar(userId: string, from?: string, to?: string, spaceId?: string, expand?: string) {
    const sid = spaceId;
    const fromDate = from ? new Date(from) : undefined;
    const toDate = to ? new Date(to) : undefined;

    // Sửa BUG-05: Hỗ trợ truy vấn Event kéo dài và không ghi đè OR trong Prisma query
    const timeFilters: Prisma.ObjectWhereInput[] = [];

    if (fromDate && toDate) {
      timeFilters.push(
        // 1. Task hoặc Event có hạn chót nằm trong khoảng
        { dueDate: { gte: fromDate, lte: toDate } },
        // 2. Event bắt đầu trong khoảng
        { startAt: { gte: fromDate, lte: toDate } },
        // 3. Event kết thúc trong khoảng
        { endAt: { gte: fromDate, lte: toDate } },
        // 4. Event kéo dài bao trùm khoảng (bắt đầu trước from và kết thúc sau to)
        {
          AND: [
            { startAt: { lte: fromDate } },
            { endAt: { gte: toDate } },
          ],
        },
      );
    } else {
      timeFilters.push(
        { dueDate: { not: null } },
        { startAt: { not: null } },
      );
    }

    const where: Prisma.ObjectWhereInput = {
      userId,
      lifecycle: ObjectLifecycle.ACTIVE,
      deletedAt: null,
      AND: [{ OR: timeFilters }],
      ...(sid && { spaceObjects: { some: { spaceId: sid } } }),
    };

    const include = {
      spaceObjects: {
        include: { space: { select: spaceSelect } },
      },
    };

    const rows = await this.prisma.object.findMany({
      where,
      orderBy: [{ dueDate: 'asc' }, { startAt: 'asc' }],
      include,
    });

    if ((expand !== '1' && expand !== 'true') || !fromDate || !toDate) return rows;

    // TG-1 (QD-85): sinh các lần dự kiến của sự kiện lặp đang mở nằm trong [fromDate, toDate)
    const heads = await this.prisma.object.findMany({
      where: {
        userId,
        type: ObjectType.EVENT,
        lifecycle: ObjectLifecycle.ACTIVE,
        deletedAt: null,
        recurrenceSpawned: false,
        recurrence: { not: Prisma.DbNull },
        startAt: { lt: toDate },
        ...(sid && { spaceObjects: { some: { spaceId: sid } } }),
      },
      include,
    });

    const MAX_VIRTUALS = 300;
    const virtuals: (typeof rows[number] & { virtual: true; seriesId: string })[] = [];
    for (const head of heads) {
      if (virtuals.length >= MAX_VIRTUALS) break;
      if (!head.startAt || !isValidRule(head.recurrence)) continue;
      if ((head.metadata as Record<string, unknown> | null)?.blockFor) continue;
      const durationMs = head.endAt ? Math.max(0, head.endAt.getTime() - head.startAt.getTime()) : 0;
      const occs = occurrencesBetween(head.startAt, head.recurrence, fromDate, toDate, {
        durationMs,
        max: Math.min(100, MAX_VIRTUALS - virtuals.length),
      });
      for (const occ of occs) {
        virtuals.push({
          ...head,
          id: `${head.id}:${occ.toISOString()}`,
          startAt: occ,
          endAt: head.endAt ? new Date(occ.getTime() + durationMs) : null,
          virtual: true,
          seriesId: head.id,
        });
      }
    }

    const timeOf = (o: typeof rows[number]) => (o.type === ObjectType.EVENT ? o.startAt : o.dueDate)?.getTime() ?? 0;
    return [...rows, ...virtuals].sort((a, b) => timeOf(a) - timeOf(b));
  }

  async getDashboardSummary(userId: string) {
    const now = new Date();
    // Không gian còn dùng được của người dùng
    const accessibleSpace: Prisma.SpaceWhereInput = { deletedAt: null, archivedAt: null, userId };

    const [
      spacesCount,
      tasksTotal,
      todoCount,
      inProgressCount,
      doneCount,
      overdueCount,
      notesCount,
      recentRows,
      recentTasks,
      upcomingDeadlines,
      upcomingEvents,
      eventsTotal,
    ] = await Promise.all([
      // 1. Số Space hoạt động
      this.prisma.space.count({ where: { userId, archivedAt: null, deletedAt: null } }),
      // 2. Tổng số task
      this.prisma.object.count({
        where: { userId, type: ObjectType.TASK, lifecycle: ObjectLifecycle.ACTIVE, deletedAt: null, status: { not: TaskStatus.CANCELLED } },
      }),
      // 3. Số việc Cần làm (TODO)
      this.prisma.object.count({
        where: { userId, type: ObjectType.TASK, lifecycle: ObjectLifecycle.ACTIVE, deletedAt: null, status: TaskStatus.TODO },
      }),
      // 4. Số việc Đang làm (IN_PROGRESS)
      this.prisma.object.count({
        where: { userId, type: ObjectType.TASK, lifecycle: ObjectLifecycle.ACTIVE, deletedAt: null, status: TaskStatus.IN_PROGRESS },
      }),
      // 5. Số việc Đã xong (DONE)
      this.prisma.object.count({
        where: { userId, type: ObjectType.TASK, lifecycle: ObjectLifecycle.ACTIVE, deletedAt: null, status: TaskStatus.DONE },
      }),
      // 6. Số việc Quá hạn (chưa xong và dueDate < now)
      this.prisma.object.count({
        where: {
          userId,
          type: ObjectType.TASK,
          lifecycle: ObjectLifecycle.ACTIVE,
          deletedAt: null,
          status: { notIn: [TaskStatus.DONE, TaskStatus.CANCELLED] },
          dueDate: { lt: now },
        },
      }),
      // 7. Số Ghi chú
      this.prisma.object.count({
        where: { userId, type: ObjectType.NOTE, lifecycle: ObjectLifecycle.ACTIVE, deletedAt: null },
      }),
      // 8. Không gian gần đây
      // Mục mới sửa (mọi loại, mọi Không gian truy cập được): cho «Mới sửa gần đây» và để xếp «Không gian gần đây»
      this.prisma.object.findMany({
        where: { lifecycle: ObjectLifecycle.ACTIVE, deletedAt: null, spaceObjects: { some: { space: accessibleSpace } } },
        orderBy: { updatedAt: 'desc' },
        take: 40,
        select: {
          id: true,
          type: true,
          title: true,
          status: true,
          kind: true,
          updatedAt: true,
          spaceObjects: { take: 1, select: { space: { select: spaceSelect } } },
        },
      }),
      // 9. Công việc gần đây
      this.prisma.object.findMany({
        where: { userId, type: ObjectType.TASK, lifecycle: ObjectLifecycle.ACTIVE, deletedAt: null },
        orderBy: { updatedAt: 'desc' },
        take: 8,
        include: {
          spaceObjects: {
            include: { space: { select: spaceSelect } },
          },
        },
      }),
      // 10. Hạn chót sắp tới
      this.prisma.object.findMany({
        where: {
          userId,
          type: ObjectType.TASK,
          lifecycle: ObjectLifecycle.ACTIVE,
          deletedAt: null,
          status: { notIn: [TaskStatus.DONE, TaskStatus.CANCELLED] },
          dueDate: { gte: now },
        },
        orderBy: { dueDate: 'asc' },
        take: 6,
        include: {
          spaceObjects: {
            include: { space: { select: spaceSelect } },
          },
        },
      }),
      // 11. Sự kiện sắp tới (BUG-14)
      this.prisma.object.findMany({
        where: {
          userId,
          type: ObjectType.EVENT,
          lifecycle: ObjectLifecycle.ACTIVE,
          deletedAt: null,
          startAt: { gte: now },
        },
        orderBy: { startAt: 'asc' },
        take: 5,
        include: {
          spaceObjects: {
            include: { space: { select: spaceSelect } },
          },
        },
      }),
      // 12. Tổng số sự kiện sắp tới
      this.prisma.object.count({
        where: { userId, type: ObjectType.EVENT, lifecycle: ObjectLifecycle.ACTIVE, deletedAt: null, startAt: { gte: now } },
      }),
    ]);

    const completionRate = tasksTotal > 0 ? Math.round((doneCount / tasksTotal) * 100) : 0;

    // Không gian gần đây (plan/12 7.5): Không gian có mục mới sửa nhất đứng trước, rồi tới Không gian mới sửa
    const order: string[] = [];
    for (const r of recentRows) {
      const sid = r.spaceObjects[0]?.space.id;
      if (sid && !order.includes(sid)) order.push(sid);
    }
    const allSpaces = await this.prisma.space.findMany({
      where: accessibleSpace,
      orderBy: { updatedAt: 'desc' },
      include: { _count: { select: { spaceObjects: true } } },
    });
    const rank = (id: string) => (order.includes(id) ? order.indexOf(id) : order.length);
    const recent = [...allSpaces].sort((x, y) => rank(x.id) - rank(y.id)).slice(0, 6);
    // Số việc chưa xong có hạn trong 7 ngày tới (kể cả quá hạn) của từng Không gian
    const soon = await this.prisma.object.findMany({
      where: {
        type: ObjectType.TASK,
        lifecycle: ObjectLifecycle.ACTIVE,
        deletedAt: null,
        status: { notIn: [TaskStatus.DONE, TaskStatus.CANCELLED] },
        dueDate: { lte: new Date(now.getTime() + 7 * 24 * 3600 * 1000) },
        ...NOT_MILESTONE,
        spaceObjects: { some: { spaceId: { in: recent.map((x) => x.id) } } },
      },
      select: { spaceObjects: { select: { spaceId: true } } },
    });
    const dueSoon = new Map<string, number>();
    for (const t of soon) for (const so of t.spaceObjects) dueSoon.set(so.spaceId, (dueSoon.get(so.spaceId) ?? 0) + 1);
    const recentSpaces = recent.map((x) => ({ ...x, dueSoon: dueSoon.get(x.id) ?? 0 }));
    const recentItems = recentRows.slice(0, 6).map(({ spaceObjects, ...o }) => ({ ...o, space: spaceObjects[0]?.space ?? null }));

    return {
      counts: {
        spacesTotal: spacesCount,
        tasksTotal,
        todo: todoCount,
        inProgress: inProgressCount,
        done: doneCount,
        overdue: overdueCount,
        notesTotal: notesCount,
        eventsTotal,
        completionRate,
      },
      upcomingDeadlines,
      upcomingEvents,
      recentSpaces,
      recentItems,
      recentTasks,
    };
  }

  /**
   * Kéo thả thẻ Kanban (spec/06 A7): đổi cột (qua ObjectsService.update để giữ trọn hiệu ứng khi xong việc:
   * completedAt, việc lặp, thông báo, khung hỏi đúc kết) và đặt thứ hạng giữa hai thẻ lân cận.
   * Phản hồi có cùng hình dạng với PATCH /objects/:id.
   */
  async moveCard(userId: string, dto: MoveCardDto) {
    const acc = await this.access.objectAccess(userId, dto.objectId);
    const card = acc
      ? await this.prisma.object.findFirst({
          where: { id: dto.objectId, type: ObjectType.TASK, lifecycle: ObjectLifecycle.ACTIVE, deletedAt: null },
          select: { id: true, status: true },
        })
      : null;
    if (!card || !acc) throw new NotFoundException('Không tìm thấy công việc');
    const ownerId = acc.object.userId;
    if (dto.beforeId === dto.objectId || dto.afterId === dto.objectId) {
      throw new BadRequestException('Thẻ lân cận không được là chính thẻ đang kéo');
    }

    // Đổi cột / trạng thái trước — có thể kèm nhắc việc, sinh lần lặp... Có cột tự đặt (QD-49) thì trạng thái theo nhóm của cột.
    let result: Record<string, unknown>;
    if (dto.columnId) {
      result = (await this.objects.update(userId, card.id, { columnId: dto.columnId })) as unknown as Record<string, unknown>;
    } else if (card.status !== dto.status) {
      result = (await this.objects.update(userId, card.id, { status: dto.status })) as unknown as Record<string, unknown>;
    } else {
      result = (await this.objects.findOne(ownerId, card.id)) as unknown as Record<string, unknown>;
    }
    // Thứ tự xếp chung trong cả nhóm trạng thái (các cột cùng nhóm dùng chung dãy thứ hạng)
    const group = (result.status as TaskStatus | null) ?? dto.status;

    const neighborIds = [dto.beforeId, dto.afterId].filter((x): x is string => !!x);
    const neighbors = neighborIds.length
      ? await this.prisma.object.findMany({
          where: { id: { in: neighborIds }, userId: ownerId, type: ObjectType.TASK, status: group, deletedAt: null },
          select: { id: true, boardRank: true },
        })
      : [];
    if (neighbors.length !== neighborIds.length) {
      throw new BadRequestException('Thẻ lân cận không nằm trong cột này');
    }
    const rankOf = (id?: string) => neighbors.find((n) => n.id === id)?.boardRank ?? null;
    const unranked = neighbors.some((n) => n.boardRank === null);

    let calc = computeRank(rankOf(dto.beforeId), rankOf(dto.afterId), unranked);
    if (calc.needsRenumber) {
      // Đánh số lại cả cột theo thứ tự hiển thị hiện tại (không tính thẻ đang kéo), rồi tính lại
      const column = await this.prisma.object.findMany({
        where: { userId: ownerId, type: ObjectType.TASK, status: group, lifecycle: ObjectLifecycle.ACTIVE, deletedAt: null, id: { not: card.id } },
        orderBy: [{ boardRank: { sort: 'asc', nulls: 'last' } }, { priority: 'desc' }, { createdAt: 'desc' }],
        select: { id: true },
      });
      const ranks = renumber(column.map((c) => c.id));
      await this.prisma.$transaction(
        [...ranks].map(([id, boardRank]) => this.prisma.object.update({ where: { id }, data: { boardRank } })),
      );
      calc = computeRank(ranks.get(dto.beforeId ?? '') ?? null, ranks.get(dto.afterId ?? '') ?? null);
    }

    const updated = await this.prisma.object.update({ where: { id: card.id }, data: { boardRank: calc.rank }, select: { boardRank: true } });
    return { ...result, boardRank: updated.boardRank };
  }
}
