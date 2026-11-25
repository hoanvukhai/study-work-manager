import { Injectable } from '@nestjs/common';
import { ObjectLifecycle, ObjectType, ReviewGrade, TaskStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { NOT_MILESTONE } from '../common/kinds';
import { startOfLocalWeek, toLocalDateKey } from '../common/timezone';

const DAY = 24 * 3600 * 1000;
const WEEK = 7 * DAY;

export interface WeekCore {
  tasksCompleted: number;
  reviews: number;
  minutes: number;
}

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  /** `offset` = số tuần lùi về trước (0 = tuần này, 1 = tuần trước...). Tuần tính từ thứ Hai, giờ Việt Nam. */
  async getWeekly(userId: string, offset = 0, now: Date = new Date(), spaceId?: string) {
    const start = new Date(startOfLocalWeek(now).getTime() - offset * WEEK);
    const end = new Date(start.getTime() + WEEK);
    const prevStart = new Date(start.getTime() - WEEK);

    const inSpace = spaceId ? { spaceObjects: { some: { spaceId } } } : {};
    const active = { userId, type: ObjectType.TASK, lifecycle: { not: ObjectLifecycle.TRASH }, deletedAt: null, ...inSpace };

    const [doneTasks, createdCount, dueInWeek, reviews, sessions, prev] = await Promise.all([
      this.prisma.object.findMany({
        where: { ...active, status: TaskStatus.DONE, completedAt: { gte: start, lt: end } },
        select: {
          id: true,
          dueDate: true,
          completedAt: true,
          spaceObjects: { select: { space: { select: { id: true, name: true, icon: true } } } },
        },
      }),
      this.prisma.object.count({ where: { ...active, createdAt: { gte: start, lt: end } } }),
      this.prisma.object.findMany({
        where: { ...active, status: { not: TaskStatus.CANCELLED }, dueDate: { gte: start, lt: end } },
        select: { status: true },
      }),
      this.prisma.flashcardReview.findMany({ where: { userId, reviewedAt: { gte: start, lt: end }, ...(spaceId && { card: { deck: inSpace } }) }, select: { reviewedAt: true, grade: true } }),
      this.prisma.studySession.findMany({
        where: { userId, createdAt: { gte: start, lt: end }, ...(spaceId && { OR: [{ spaceId }, { spaceId: null, object: inSpace }] }) },
        select: { createdAt: true, minutes: true },
      }),
      this.core(userId, prevStart, start, spaceId),
    ]);

    const dayKeys = Array.from({ length: 7 }, (_, i) => toLocalDateKey(new Date(start.getTime() + i * DAY)));
    const days = dayKeys.map((date) => ({ date, tasksCompleted: 0, reviews: 0, minutes: 0 }));
    const slot = (d: Date) => days.find((x) => x.date === toLocalDateKey(d));
    for (const t of doneTasks) if (t.completedAt) slot(t.completedAt)!.tasksCompleted += 1;
    for (const r of reviews) slot(r.reviewedAt)!.reviews += 1;
    for (const s of sessions) slot(s.createdAt)!.minutes += s.minutes;

    // Đúng hạn = xong trước hoặc đúng hạn chót (chỉ tính việc có hạn chót)
    const withDue = doneTasks.filter((t) => t.dueDate && t.completedAt);
    const onTime = withDue.filter((t) => t.completedAt!.getTime() <= t.dueDate!.getTime()).length;

    const bySpace = new Map<string, { id: string; name: string; icon: string; completed: number }>();
    for (const t of doneTasks) {
      for (const so of t.spaceObjects) {
        const cur = bySpace.get(so.space.id) ?? { ...so.space, completed: 0 };
        cur.completed += 1;
        bySpace.set(so.space.id, cur);
      }
    }

    const dueDone = dueInWeek.filter((t) => t.status === TaskStatus.DONE).length;
    const remembered = reviews.filter((r) => r.grade !== ReviewGrade.AGAIN).length;
    const minutes = sessions.reduce((sum, s) => sum + s.minutes, 0);

    return {
      weekStart: toLocalDateKey(start),
      weekEnd: toLocalDateKey(new Date(end.getTime() - DAY)),
      isCurrentWeek: offset === 0,
      tasks: {
        completed: doneTasks.length,
        created: createdCount,
        dueInWeek: dueInWeek.length,
        dueAndDone: dueDone,
        dueNotDone: dueInWeek.length - dueDone,
        onTimeRate: withDue.length > 0 ? Math.round((onTime / withDue.length) * 100) : null,
      },
      study: {
        reviews: reviews.length,
        retentionRate: reviews.length > 0 ? Math.round((remembered / reviews.length) * 100) : null,
        minutes,
        activeDays: days.filter((d) => d.reviews > 0 || d.minutes > 0).length,
      },
      days,
      topSpaces: [...bySpace.values()].sort((a, b) => b.completed - a.completed).slice(0, 5),
      vsPreviousWeek: {
        tasksCompleted: doneTasks.length - prev.tasksCompleted,
        reviews: reviews.length - prev.reviews,
        minutes: minutes - prev.minutes,
      },
    };
  }

  private async core(userId: string, from: Date, to: Date, spaceId?: string): Promise<WeekCore> {
    const inSpace = spaceId ? { spaceObjects: { some: { spaceId } } } : {};
    const [tasksCompleted, reviews, sessions] = await Promise.all([
      this.prisma.object.count({
        where: { userId, type: ObjectType.TASK, lifecycle: { not: ObjectLifecycle.TRASH }, deletedAt: null, status: TaskStatus.DONE, completedAt: { gte: from, lt: to }, ...inSpace },
      }),
      this.prisma.flashcardReview.count({ where: { userId, reviewedAt: { gte: from, lt: to }, ...(spaceId && { card: { deck: inSpace } }) } }),
      this.prisma.studySession.aggregate({
        where: { userId, createdAt: { gte: from, lt: to }, ...(spaceId && { OR: [{ spaceId }, { spaceId: null, object: inSpace }] }) },
        _sum: { minutes: true },
      }),
    ]);
    return { tasksCompleted, reviews, minutes: sessions._sum.minutes ?? 0 };
  }

  /**
   * Ma trận hoạt động theo ngày kiểu GitHub trong `weeks` tuần gần nhất (mặc định 16 tuần) và cơ cấu trạng thái việc.
   * Giờ tính theo múi giờ Việt Nam, cột tuần bắt đầu từ thứ Hai.
   */
  async getActivity(userId: string, weeks = 16, now: Date = new Date(), spaceId?: string) {
    const currentWeekStart = startOfLocalWeek(now);
    const end = new Date(currentWeekStart.getTime() + WEEK);
    const start = new Date(currentWeekStart.getTime() - (weeks - 1) * WEEK);
    const totalDays = weeks * 7;

    const inSpace = spaceId ? { spaceObjects: { some: { spaceId } } } : {};
    const activePlainTasks = {
      userId,
      type: ObjectType.TASK,
      lifecycle: ObjectLifecycle.ACTIVE,
      deletedAt: null,
      status: { not: TaskStatus.CANCELLED },
      ...NOT_MILESTONE,
      ...inSpace,
    };

    const [doneInWindow, notesInWindow, reviews, sessions, currentTasks] = await Promise.all([
      this.prisma.object.findMany({
        where: {
          userId,
          type: ObjectType.TASK,
          lifecycle: { not: ObjectLifecycle.TRASH },
          deletedAt: null,
          status: TaskStatus.DONE,
          completedAt: { gte: start, lt: end },
          ...inSpace,
        },
        select: { completedAt: true },
      }),
      this.prisma.object.findMany({
        where: {
          userId,
          type: ObjectType.NOTE,
          lifecycle: { not: ObjectLifecycle.TRASH },
          deletedAt: null,
          updatedAt: { gte: start, lt: end },
          ...inSpace,
        },
        select: { updatedAt: true },
      }),
      this.prisma.flashcardReview.findMany({
        where: { userId, reviewedAt: { gte: start, lt: end }, ...(spaceId && { card: { deck: inSpace } }) },
        select: { reviewedAt: true },
      }),
      this.prisma.studySession.findMany({
        where: { userId, createdAt: { gte: start, lt: end }, ...(spaceId && { OR: [{ spaceId }, { spaceId: null, object: inSpace }] }) },
        select: { createdAt: true, minutes: true },
      }),
      this.prisma.object.findMany({
        where: activePlainTasks,
        select: { status: true, dueDate: true },
      }),
    ]);

    const dayMap = new Map<string, { date: string; tasksCompleted: number; notesTouched: number; reviews: number; minutes: number }>();
    for (let i = 0; i < totalDays; i += 1) {
      const date = toLocalDateKey(new Date(start.getTime() + i * DAY));
      dayMap.set(date, { date, tasksCompleted: 0, notesTouched: 0, reviews: 0, minutes: 0 });
    }

    for (const t of doneInWindow) {
      const slot = t.completedAt ? dayMap.get(toLocalDateKey(t.completedAt)) : undefined;
      if (slot) slot.tasksCompleted += 1;
    }
    for (const n of notesInWindow) {
      const slot = dayMap.get(toLocalDateKey(n.updatedAt));
      if (slot) slot.notesTouched += 1;
    }
    for (const r of reviews) {
      const slot = dayMap.get(toLocalDateKey(r.reviewedAt));
      if (slot) slot.reviews += 1;
    }
    for (const s of sessions) {
      const slot = dayMap.get(toLocalDateKey(s.createdAt));
      if (slot) slot.minutes += s.minutes;
    }

    const toLevel = (score: number): 0 | 1 | 2 | 3 | 4 => {
      if (score <= 0) return 0;
      if (score === 1) return 1;
      if (score <= 3) return 2;
      if (score <= 6) return 3;
      return 4;
    };

    const days = [...dayMap.values()].map((d) => {
      const focusUnits = d.minutes > 0 ? Math.max(1, Math.round(d.minutes / 25)) : 0;
      const total = d.tasksCompleted + d.notesTouched + d.reviews + focusUnits;
      return { ...d, total, level: toLevel(total) };
    });

    const todayKey = toLocalDateKey(now);
    const todayIdx = days.findIndex((d) => d.date === todayKey);
    const effectiveTodayIdx = todayIdx >= 0 ? todayIdx : days.length - 1;

    let activeDays = 0;
    let longestStreak = 0;
    let run = 0;
    for (let i = 0; i <= effectiveTodayIdx; i += 1) {
      if (days[i].total > 0) {
        activeDays += 1;
        run += 1;
        if (run > longestStreak) longestStreak = run;
      } else {
        run = 0;
      }
    }

    let currentStreak = 0;
    let idx = effectiveTodayIdx;
    if (idx > 0 && days[idx].total === 0 && days[idx - 1].total > 0) idx -= 1;
    while (idx >= 0 && days[idx].total > 0) {
      currentStreak += 1;
      idx -= 1;
    }

    const nowMs = now.getTime();
    const in7DaysMs = nowMs + 7 * DAY;
    let todo = 0;
    let inProgress = 0;
    let done = 0;
    let overdue = 0;
    let dueToday = 0;
    let dueThisWeek = 0;
    let laterOrUnscheduled = 0;
    for (const t of currentTasks) {
      if (t.status === TaskStatus.DONE) {
        done += 1;
      } else {
        if (t.status === TaskStatus.IN_PROGRESS) inProgress += 1;
        else todo += 1;
        if (t.dueDate && t.dueDate.getTime() < nowMs) {
          overdue += 1;
        } else if (t.dueDate && toLocalDateKey(t.dueDate) === todayKey) {
          dueToday += 1;
        } else if (t.dueDate && t.dueDate.getTime() <= in7DaysMs) {
          dueThisWeek += 1;
        } else {
          laterOrUnscheduled += 1;
        }
      }
    }

    return {
      startDate: days[0]?.date ?? todayKey,
      endDate: days[days.length - 1]?.date ?? todayKey,
      today: todayKey,
      weeks,
      activeDays,
      currentStreak,
      longestStreak,
      totals: {
        tasksCompleted: doneInWindow.length,
        notesTouched: notesInWindow.length,
        reviews: reviews.length,
        minutes: sessions.reduce((sum, s) => sum + s.minutes, 0),
      },
      taskBreakdown: {
        todo,
        inProgress,
        done,
        overdue,
        dueToday,
        dueThisWeek,
        laterOrUnscheduled,
        total: currentTasks.length,
      },
      days,
    };
  }
}
