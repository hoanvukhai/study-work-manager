import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ObjectType, TaskStatus, ObjectLifecycle, Prisma } from '@prisma/client';
import { ObjectsService } from '../object/objects.service';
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
  ) {}

  async getKanban(userId: string, spaceId?: string) {
    const where: Prisma.ObjectWhereInput = {
      userId,
      type: ObjectType.TASK,
      lifecycle: ObjectLifecycle.ACTIVE,
      deletedAt: null,
      ...(spaceId && {
        spaceObjects: {
          some: { spaceId },
        },
      }),
    };

    const tasks = await this.prisma.object.findMany({
      where,
      // Thẻ đã được kéo thả có thứ hạng riêng (tăng dần); thẻ chưa sắp xếp theo ưu tiên rồi ngày tạo, nằm sau
      orderBy: [{ boardRank: { sort: 'asc', nulls: 'last' } }, { priority: 'desc' }, { createdAt: 'desc' }],
      include: {
        spaceObjects: {
          include: { space: { select: spaceSelect } },
        },
      },
    });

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

  async getCalendar(userId: string, from?: string, to?: string, spaceId?: string) {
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
      OR: timeFilters,
      ...(spaceId && {
        spaceObjects: {
          some: { spaceId },
        },
      }),
    };

    return this.prisma.object.findMany({
      where,
      orderBy: [{ dueDate: 'asc' }, { startAt: 'asc' }],
      include: {
        spaceObjects: {
          include: { space: { select: spaceSelect } },
        },
      },
    });
  }

  async getDashboardSummary(userId: string) {
    const now = new Date();

    const [
      spacesCount,
      tasksTotal,
      todoCount,
      inProgressCount,
      doneCount,
      overdueCount,
      notesCount,
      recentSpaces,
      recentTasks,
      upcomingDeadlines,
      upcomingEvents,
      eventsTotal,
    ] = await Promise.all([
      // 1. Số Space hoạt động
      this.prisma.space.count({ where: { userId, archivedAt: null } }),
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
      this.prisma.space.findMany({
        where: { userId, archivedAt: null },
        orderBy: { updatedAt: 'desc' },
        take: 6,
        include: {
          _count: { select: { spaceObjects: true } },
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
      recentTasks,
    };
  }

  /**
   * Kéo thả thẻ Kanban (spec/06 A7): đổi cột (qua ObjectsService.update để giữ trọn hiệu ứng khi xong việc:
   * completedAt, việc lặp, thông báo, khung hỏi đúc kết) và đặt thứ hạng giữa hai thẻ lân cận.
   * Phản hồi có cùng hình dạng với PATCH /objects/:id.
   */
  async moveCard(userId: string, dto: MoveCardDto) {
    const card = await this.prisma.object.findFirst({
      where: { id: dto.objectId, userId, type: ObjectType.TASK, lifecycle: ObjectLifecycle.ACTIVE, deletedAt: null },
      select: { id: true, status: true },
    });
    if (!card) throw new NotFoundException('Không tìm thấy công việc');
    if (dto.beforeId === dto.objectId || dto.afterId === dto.objectId) {
      throw new BadRequestException('Thẻ lân cận không được là chính thẻ đang kéo');
    }

    // Đổi trạng thái trước (nếu đổi cột) — có thể kèm khung hỏi đúc kết, nhắc việc, sinh lần lặp...
    let result: Record<string, unknown>;
    if (card.status !== dto.status) {
      result = (await this.objects.update(userId, card.id, { status: dto.status })) as unknown as Record<string, unknown>;
    } else {
      result = (await this.objects.findOne(userId, card.id)) as unknown as Record<string, unknown>;
    }

    const neighborIds = [dto.beforeId, dto.afterId].filter((x): x is string => !!x);
    const neighbors = neighborIds.length
      ? await this.prisma.object.findMany({
          where: { id: { in: neighborIds }, userId, type: ObjectType.TASK, status: dto.status, deletedAt: null },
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
        where: { userId, type: ObjectType.TASK, status: dto.status, lifecycle: ObjectLifecycle.ACTIVE, deletedAt: null, id: { not: card.id } },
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
