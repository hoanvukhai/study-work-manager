import { Injectable } from '@nestjs/common';
import { ObjectLifecycle, ObjectType, Prisma, RelationType, TaskStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { NOT_CLASS } from '../common/kinds';
import { eventEndedAt } from '../notifications/rules';
import { EVENT_DEFAULT_MINUTES } from './constants';
import {
  Eligibility,
  evaluateReflection,
  KindValue,
  ReflectContext,
  ReflectionState,
  reflectionState,
  Suggestion,
  suggestTarget,
} from './reflect-rules';

const MIN = 60 * 1000;

/** Khoá bật "Nhắc đúc kết" của Không gian: THIẾU KHOÁ = TẮT (khác các công cụ cũ). */
export function reflectEnabled(settings: unknown): boolean {
  return !!settings && typeof settings === 'object' && (settings as Record<string, unknown>).enableReflect === true;
}

export interface LoadedContext {
  ctx: ReflectContext;
  kinds: KindValue[];
  state: ReflectionState;
  eligibility: Eligibility;
  suggestion: Suggestion;
  doneAt: Date | null;
}

export { eventEndedAt };

const alive = { lifecycle: { not: ObjectLifecycle.TRASH }, deletedAt: null } as const;

/**
 * Nạp ngữ cảnh theo lô (≤ 5 truy vấn cho mọi số lượng mục) rồi chạy các hàm thuần.
 * Module nào cũng import được vì chỉ phụ thuộc PrismaService.
 */
@Injectable()
export class ReflectionContextService {
  constructor(private readonly prisma: PrismaService) {}

  async isEnabledForUser(userId: string): Promise<boolean> {
    const s = await this.prisma.notificationSettings.findUnique({ where: { userId }, select: { enableReflect: true } });
    return s ? s.enableReflect : true; // chưa có dòng cài đặt = mặc định bật
  }

  async loadContexts(userId: string, ids: string[], now: Date = new Date()): Promise<Map<string, LoadedContext>> {
    const out = new Map<string, LoadedContext>();
    if (ids.length === 0) return out;

    const [objects, rels, sessions, refl] = await Promise.all([
      this.prisma.object.findMany({
        where: { userId, id: { in: ids } },
        select: {
          id: true,
          type: true,
          title: true,
          reflectPref: true,
          status: true,
          startAt: true,
          endAt: true,
          completedAt: true,
          estimatedMinutes: true,
          recurrence: true,
          kind: true,
          spaceObjects: { select: { space: { select: { id: true, name: true, settings: true } } } },
        },
      }),
      this.prisma.objectRelation.findMany({
        where: { OR: [{ fromObjectId: { in: ids } }, { toObjectId: { in: ids } }] },
        orderBy: { createdAt: 'desc' },
        select: {
          fromObjectId: true,
          toObjectId: true,
          relationType: true,
          fromObject: { select: { id: true, type: true, title: true, lifecycle: true, deletedAt: true, updatedAt: true } },
          toObject: { select: { id: true, type: true, title: true, lifecycle: true, deletedAt: true, updatedAt: true } },
        },
      }),
      this.prisma.studySession.groupBy({
        by: ['objectId'],
        where: { userId, objectId: { in: ids } },
        _sum: { minutes: true },
      }),
      this.prisma.reflection.findMany({ where: { userId, objectId: { in: ids } }, select: { objectId: true, kind: true } }),
    ]);

    const focus = new Map(sessions.map((s) => [s.objectId, s._sum.minutes ?? 0]));
    const kindsBy = new Map<string, KindValue[]>();
    for (const r of refl) {
      const list = kindsBy.get(r.objectId) ?? [];
      list.push(r.kind);
      kindsBy.set(r.objectId, list);
    }

    type Counter = { child: number; isChild: boolean; sources: ReflectContext['sources']; linked: Map<string, { id: string; title: string; at: number }>; learnFor: { id: string; title: string }[] };
    const by = new Map<string, Counter>();
    const get = (id: string): Counter => {
      let c = by.get(id);
      if (!c) by.set(id, (c = { child: 0, isChild: false, sources: [], linked: new Map(), learnFor: [] }));
      return c;
    };
    const idSet = new Set(ids);
    const isAlive = (o: { lifecycle: ObjectLifecycle; deletedAt: Date | null }) =>
      o.lifecycle !== ObjectLifecycle.TRASH && o.deletedAt === null;

    for (const r of rels) {
      const from = r.fromObject;
      const to = r.toObject;
      if (r.relationType === RelationType.PARENT_OF) {
        if (idSet.has(from.id) && isAlive(to)) get(from.id).child += 1;
        if (idSet.has(to.id) && isAlive(from)) get(to.id).isChild = true;
      } else if (r.relationType === RelationType.SPAWNED_FROM) {
        if (idSet.has(from.id) && isAlive(to) && (to.type === ObjectType.NOTE || to.type === ObjectType.REFERENCE)) {
          get(from.id).sources.push({ id: to.id, type: to.type, title: to.title }); // rels đã sắp mới nhất trước
        }
      } else if (r.relationType === RelationType.LEARN_FOR) {
        if (idSet.has(from.id) && isAlive(to)) get(from.id).learnFor.push({ id: to.id, title: to.title });
      } else if (r.relationType === RelationType.RELATES_TO || r.relationType === RelationType.REFERENCES) {
        const pairs: [typeof from, typeof to][] = [[from, to], [to, from]];
        for (const [self, other] of pairs) {
          if (idSet.has(self.id) && other.type === ObjectType.NOTE && isAlive(other)) {
            get(self.id).linked.set(other.id, { id: other.id, title: other.title, at: other.updatedAt.getTime() });
          }
        }
      }
    }

    for (const o of objects) {
      const c = get(o.id);
      const rule = o.recurrence as { freq?: string } | null;
      const endedAt = o.type === ObjectType.EVENT ? eventEndedAt(o.startAt, o.endAt) : null;
      const ctx: ReflectContext = {
        type: o.type,
        title: o.title,
        pref: o.reflectPref,
        status: o.status,
        ended: !!endedAt && endedAt.getTime() <= now.getTime(),
        estimatedMinutes: o.estimatedMinutes,
        childCount: c.child,
        isChild: c.isChild,
        recurrenceFreq: rule?.freq === 'DAILY' || rule?.freq === 'WEEKLY' || rule?.freq === 'MONTHLY' ? rule.freq : null,
        sources: c.sources,
        linkedNotes: [...c.linked.values()].sort((a, b) => b.at - a.at).map(({ id, title }) => ({ id, title })),
        reflectSpaces: o.spaceObjects.filter((so) => reflectEnabled(so.space.settings)).map((so) => ({ id: so.space.id, name: so.space.name })),
        focusMinutes: focus.get(o.id) ?? 0,
        kind: o.kind,
        learnFor: c.learnFor,
      };
      const kinds = kindsBy.get(o.id) ?? [];
      out.set(o.id, {
        ctx,
        kinds,
        state: reflectionState(ctx, kinds),
        eligibility: evaluateReflection(ctx),
        suggestion: suggestTarget(ctx),
        doneAt: o.type === ObjectType.TASK ? o.completedAt : endedAt,
      });
    }
    return out;
  }

  /**
   * Khung hỏi sau khi một Việc vừa chuyển sang Xong: trả null nếu không nên hỏi
   * (không đáng, đã đúc kết/bỏ qua, hoặc tài khoản tắt nhắc).
   */
  async promptFor(userId: string, objectId: string, now: Date = new Date()) {
    if (!(await this.isEnabledForUser(userId))) return null;
    const loaded = (await this.loadContexts(userId, [objectId], now)).get(objectId);
    if (!loaded || loaded.state !== 'PENDING') return null;
    return { prompt: true as const, reasons: loaded.eligibility.reasons, suggestion: loaded.suggestion };
  }

  /**
   * Hàng chờ đúc kết (spec L3). Ứng viên: Việc xong / Sự kiện đã kết thúc trong cửa sổ `sinceDays`,
   * ACTIVE, chưa có dòng đúc kết nào, rồi lọc bằng luật "đáng đúc kết".
   */
  async pending(userId: string, opts: { sinceDays: number; cap: number; limit?: number; offset?: number; now?: Date; spaceId?: string; courseId?: string }) {
    const now = opts.now ?? new Date();
    const since = new Date(now.getTime() - opts.sinceDays * 24 * 3600 * 1000);
    const evMin = new Date(since.getTime() - EVENT_DEFAULT_MINUTES * MIN);
    const base: Prisma.ObjectWhereInput = {
      userId,
      lifecycle: ObjectLifecycle.ACTIVE,
      deletedAt: null,
      reflections: { none: {} },
      ...NOT_CLASS, // buổi học không chiếm chỗ của mục thật trong giới hạn `cap`
      ...(opts.spaceId && { spaceObjects: { some: { spaceId: opts.spaceId } } }),
      ...(opts.courseId && { courseId: opts.courseId }),
    };

    const [tasks, events] = await Promise.all([
      this.prisma.object.findMany({
        where: { ...base, type: ObjectType.TASK, status: TaskStatus.DONE, completedAt: { gte: since, lte: now } },
        orderBy: { completedAt: 'desc' },
        take: opts.cap,
        select: { id: true },
      }),
      this.prisma.object.findMany({
        where: { ...base, type: ObjectType.EVENT, startAt: { gte: evMin, lte: now } },
        orderBy: { startAt: 'desc' },
        take: opts.cap,
        select: { id: true },
      }),
    ]);

    const loaded = await this.loadContexts(userId, [...tasks, ...events].map((o) => o.id), now);
    const items = [...loaded.entries()]
      .filter(([, l]) => l.state === 'PENDING' && l.doneAt && l.doneAt.getTime() >= since.getTime() && l.doneAt.getTime() <= now.getTime())
      .sort((a, b) => b[1].doneAt!.getTime() - a[1].doneAt!.getTime());

    const total = items.length;
    const page = items.slice(opts.offset ?? 0, (opts.offset ?? 0) + (opts.limit ?? 20));
    return { total, items: page.map(([id, l]) => ({ id, ...l })) };
  }
}
