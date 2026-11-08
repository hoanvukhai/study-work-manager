import { Injectable, NotFoundException } from '@nestjs/common';
import { ObjectLifecycle, ObjectType, Prisma, ReflectionKind, RelationType, TaskStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { QUICK_REVIEW_WINDOW_DAYS, UNDO_WINDOW_MINUTES } from './constants';
import { plainExcerpt } from './excerpt';
import { LibraryQueryDto } from './dto/loop.dto';
import { eventEndedAt, ReflectionContextService } from './reflection-context.service';
import { AccessService } from '../collab/access.service';
import { NOT_CLASS } from '../common/kinds';

const MIN = 60 * 1000;
const DAY = 24 * 3600 * 1000;
const alive: Prisma.ObjectWhereInput = { lifecycle: { not: ObjectLifecycle.TRASH }, deletedAt: null };

interface SpawnedLite {
  type: ObjectType;
  status: TaskStatus | null;
  startAt: Date | null;
  endAt: Date | null;
}

/** Tiến độ áp dụng: bỏ Việc huỷ; Việc Xong và Sự kiện đã qua tính là xong. */
export function appliedProgress(items: SpawnedLite[], now: Date): { done: number; total: number } {
  let done = 0;
  let total = 0;
  for (const o of items) {
    if (o.type === ObjectType.TASK && o.status === TaskStatus.CANCELLED) continue;
    total += 1;
    if (o.type === ObjectType.TASK && o.status === TaskStatus.DONE) done += 1;
    if (o.type === ObjectType.EVENT) {
      const end = eventEndedAt(o.startAt, o.endAt);
      if (end && end.getTime() <= now.getTime()) done += 1;
    }
  }
  return { done, total };
}

const excerpt160 = (text: string | null) => (text ? Array.from(text).slice(0, 160).join('') : '');

@Injectable()
export class LoopQueryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: ReflectionContextService,
    private readonly access: AccessService,
  ) {}

  /** Thông tin vòng lặp của một mục, cho khung chi tiết (spec/04 §2.1). */
  async objectInfo(userId: string, id: string, now: Date = new Date()) {
    const obj = await this.prisma.object.findFirst({
      where: { id, userId },
      select: { id: true, type: true, status: true, dueDate: true },
    });
    if (!obj) throw new NotFoundException('Không tìm thấy mục');

    const out: Record<string, unknown> = { objectId: obj.id, type: obj.type };
    if (obj.type !== ObjectType.NOTE) out.experience = await this.experience(userId, obj, now);
    if (obj.type === ObjectType.NOTE || obj.type === ObjectType.REFERENCE) out.knowledge = await this.knowledge(userId, obj.id, now);
    return out;
  }

  private async experience(userId: string, obj: { id: string; type: ObjectType; status: TaskStatus | null; dueDate: Date | null }, now: Date) {
    const loaded = (await this.ctx.loadContexts(userId, [obj.id], now)).get(obj.id)!;

    const [spawnedFrom, lessons, latest, learners] = await Promise.all([
      this.prisma.objectRelation.findMany({
        where: { fromObjectId: obj.id, relationType: RelationType.SPAWNED_FROM, toObject: alive },
        orderBy: { createdAt: 'desc' },
        select: { id: true, label: true, toObject: { select: { id: true, type: true, title: true } } },
      }),
      this.prisma.reflection.findMany({
        where: { objectId: obj.id, userId, kind: { not: ReflectionKind.SKIPPED } },
        orderBy: { createdAt: 'desc' },
        include: { note: { select: { id: true, title: true } } },
      }),
      this.prisma.reflection.findFirst({ where: { objectId: obj.id, userId }, orderBy: { createdAt: 'desc' }, select: { id: true, createdAt: true } }),
      // Các mục cần học đang phục vụ việc này (LEARN_FOR đi vào)
      this.prisma.objectRelation.findMany({
        where: { toObjectId: obj.id, relationType: RelationType.LEARN_FOR, fromObject: { ...alive } },
        select: { fromObject: { select: { id: true, title: true, status: true } } },
      }),
    ]);

    const undo =
      latest && now.getTime() - latest.createdAt.getTime() <= UNDO_WINDOW_MINUTES * MIN
        ? { reflectionId: latest.id, until: new Date(latest.createdAt.getTime() + UNDO_WINDOW_MINUTES * MIN) }
        : null;

    return {
      state: loaded.state,
      reflectPref: loaded.ctx.pref,
      eligibility: { ...loaded.eligibility, suppressedBy: loaded.eligibility.suppressedBy ?? null },
      suggestion: loaded.suggestion,
      spawnedFrom: spawnedFrom.map((r) => ({ relationId: r.id, object: r.toObject, label: r.label })),
      learnFor: loaded.ctx.learnFor ?? [],
      learners: learners.map((r) => r.fromObject),
      lessons: lessons.map((l) => ({
        reflectionId: l.id,
        kind: l.kind,
        source: l.source,
        note: l.note,
        excerpt: excerpt160(l.content),
        createdAt: l.createdAt,
      })),
      skipped: loaded.state === 'SKIPPED',
      undo,
      quickReview: obj.type === ObjectType.TASK ? await this.quickReview(userId, obj, loaded.ctx, now) : null,
    };
  }

  /** L5: việc sắp hạn + ghi chú liên quan có thẻ đến hạn ôn. */
  private async quickReview(
    userId: string,
    obj: { id: string; status: TaskStatus | null; dueDate: Date | null },
    ctx: { sources: { id: string; type: string }[]; linkedNotes: { id: string; title: string }[] },
    now: Date,
  ) {
    if (obj.status !== TaskStatus.TODO && obj.status !== TaskStatus.IN_PROGRESS) return null;
    if (!obj.dueDate || obj.dueDate.getTime() > now.getTime() + QUICK_REVIEW_WINDOW_DAYS * DAY) return null;

    const titles = new Map<string, string>();
    const noteIds: string[] = [];
    for (const s of ctx.sources) if (s.type === 'NOTE' && !noteIds.includes(s.id)) noteIds.push(s.id);
    for (const n of ctx.linkedNotes) if (!noteIds.includes(n.id)) noteIds.push(n.id);
    if (noteIds.length === 0) return null;

    const due = await this.prisma.flashcard.groupBy({
      by: ['objectId'],
      where: { userId, objectId: { in: noteIds }, dueAt: { lte: now } },
      _count: { _all: true },
    });
    if (due.length === 0) return null;

    const notes = await this.prisma.object.findMany({ where: { id: { in: due.map((d) => d.objectId) } }, select: { id: true, title: true } });
    for (const n of notes) titles.set(n.id, n.title);
    const counts = new Map(due.map((d) => [d.objectId, d._count._all]));
    const withDue = noteIds.filter((n) => counts.has(n));
    return {
      noteIds: withDue,
      dueCards: withDue.reduce((sum, n) => sum + (counts.get(n) ?? 0), 0),
      firstNoteTitle: titles.get(withDue[0]) ?? '',
    };
  }

  private async knowledge(userId: string, noteId: string, now: Date) {
    const [spawnedRows, lessonRows] = await Promise.all([
      this.prisma.objectRelation.findMany({
        where: { toObjectId: noteId, relationType: RelationType.SPAWNED_FROM, fromObject: { userId, ...alive } },
        select: {
          id: true,
          label: true,
          fromObject: { select: { id: true, type: true, title: true, status: true, dueDate: true, startAt: true, endAt: true } },
        },
      }),
      this.prisma.reflection.findMany({
        where: { noteId, userId, kind: { not: ReflectionKind.SKIPPED } },
        select: { createdAt: true, object: { select: { id: true, type: true, title: true } } },
      }),
    ]);

    const when = (o: { dueDate: Date | null; startAt: Date | null }) => (o.dueDate ?? o.startAt)?.getTime() ?? Number.MAX_SAFE_INTEGER;
    const spawned = spawnedRows
      .map((r) => ({ relationId: r.id, object: r.fromObject, label: r.label }))
      .sort((a, b) => when(a.object) - when(b.object));

    const grouped = new Map<string, { object: { id: string; type: ObjectType; title: string }; lessons: number; lastAt: Date }>();
    for (const l of lessonRows) {
      const g = grouped.get(l.object.id);
      if (!g) grouped.set(l.object.id, { object: l.object, lessons: 1, lastAt: l.createdAt });
      else {
        g.lessons += 1;
        if (l.createdAt > g.lastAt) g.lastAt = l.createdAt;
      }
    }

    return {
      applied: appliedProgress(spawned.map((s) => s.object), now),
      spawned,
      lessonCount: lessonRows.length,
      learnedFrom: [...grouped.values()].sort((a, b) => b.lastAt.getTime() - a.lastAt.getTime()),
    };
  }

  /** Huy hiệu cho các mục trong một Không gian (spec L7). Trường rỗng bị bỏ khỏi kết quả. */
  async badges(userId: string, spaceId: string, now: Date = new Date()) {
    const space = await this.prisma.space.findFirst({ where: { id: spaceId, userId }, select: { id: true } });
    if (!space) throw new NotFoundException('Không tìm thấy Không gian');

    const members = await this.prisma.object.findMany({
      where: { userId, lifecycle: ObjectLifecycle.ACTIVE, deletedAt: null, spaceObjects: { some: { spaceId } } },
      select: { id: true, type: true, status: true },
    });

    const experienceIds = members
      .filter((o) => (o.type === ObjectType.TASK && o.status === TaskStatus.DONE) || o.type === ObjectType.EVENT)
      .map((o) => o.id);
    const knowledgeIds = members.filter((o) => o.type === ObjectType.NOTE || o.type === ObjectType.REFERENCE).map((o) => o.id);

    const [contexts, lessonCounts, spawned] = await Promise.all([
      this.ctx.loadContexts(userId, experienceIds, now),
      knowledgeIds.length
        ? this.prisma.reflection.groupBy({
            by: ['noteId'],
            where: { userId, noteId: { in: knowledgeIds }, kind: { not: ReflectionKind.SKIPPED } },
            _count: { _all: true },
          })
        : Promise.resolve([]),
      knowledgeIds.length
        ? this.prisma.objectRelation.findMany({
            where: { toObjectId: { in: knowledgeIds }, relationType: RelationType.SPAWNED_FROM, fromObject: { userId, ...alive } },
            select: { toObjectId: true, fromObject: { select: { type: true, status: true, startAt: true, endAt: true } } },
          })
        : Promise.resolve([]),
    ]);

    const items: Record<string, { pending?: true; lessons?: number; applied?: { done: number; total: number } }> = {};
    for (const [id, l] of contexts) if (l.state === 'PENDING') items[id] = { pending: true };
    for (const row of lessonCounts) if (row.noteId) items[row.noteId] = { ...items[row.noteId], lessons: row._count._all };
    const byNote = new Map<string, SpawnedLite[]>();
    for (const r of spawned) {
      const list = byNote.get(r.toObjectId) ?? [];
      list.push(r.fromObject);
      byNote.set(r.toObjectId, list);
    }
    for (const [noteId, list] of byNote) {
      const applied = appliedProgress(list, now);
      if (applied.total > 0) items[noteId] = { ...items[noteId], applied };
    }
    return { items };
  }

  /**
   * A2: Kho tri thức — Ghi chú và Tài liệu đang hoạt động kèm số liệu vòng lặp
   * (bài học, tiến độ áp dụng, thẻ ôn). Nạp theo lô, lọc/sắp xếp/phân trang trong bộ nhớ (tối đa 1.000 mục).
   */
  async library(userId: string, q: LibraryQueryDto, now: Date = new Date()) {
    const sid = await this.access.resolveSpace(q.spaceId, q.courseId);
    const where: Prisma.ObjectWhereInput = {
      ...(await this.access.ownerFilter(userId, sid)),
      lifecycle: ObjectLifecycle.ACTIVE,
      deletedAt: null,
      type: q.type ?? { in: [ObjectType.NOTE, ObjectType.REFERENCE] },
      ...(sid && { spaceObjects: { some: { spaceId: sid } } }),
      ...(q.courseId && { courseId: q.courseId }),
      ...(q.search?.trim() && {
        OR: [
          { title: { contains: q.search.trim(), mode: 'insensitive' as Prisma.QueryMode } },
          { description: { contains: q.search.trim(), mode: 'insensitive' as Prisma.QueryMode } },
        ],
      }),
    };
    const baseRaw = await this.prisma.object.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      take: 1000,
      select: {
        id: true,
        userId: true,
        type: true,
        title: true,
        description: true,
        updatedAt: true,
        spaceObjects: { select: { space: { select: { id: true, name: true, icon: true } } } },
      },
    });
    const base = await this.access.redactSpaces(userId, baseRaw);
    const ids = base.map((o) => o.id);

    const [lessonGroups, spawnRows, cardTotals, cardDue] = ids.length
      ? await Promise.all([
          this.prisma.reflection.groupBy({
            by: ['noteId'],
            where: { userId, noteId: { in: ids }, kind: { not: ReflectionKind.SKIPPED } },
            _count: { _all: true },
            _max: { createdAt: true },
          }),
          this.prisma.objectRelation.findMany({
            where: { toObjectId: { in: ids }, relationType: RelationType.SPAWNED_FROM, fromObject: { userId, ...alive } },
            select: { toObjectId: true, fromObject: { select: { type: true, status: true, startAt: true, endAt: true } } },
          }),
          this.prisma.flashcard.groupBy({ by: ['objectId'], where: { userId, objectId: { in: ids } }, _count: { _all: true } }),
          this.prisma.flashcard.groupBy({ by: ['objectId'], where: { userId, objectId: { in: ids }, dueAt: { lte: now } }, _count: { _all: true } }),
        ])
      : [[], [], [], []];

    const lessons = new Map(lessonGroups.map((g) => [g.noteId as string, { count: g._count._all, last: g._max.createdAt }]));
    const spawnedBy = new Map<string, SpawnedLite[]>();
    for (const r of spawnRows) {
      const list = spawnedBy.get(r.toObjectId) ?? [];
      list.push(r.fromObject);
      spawnedBy.set(r.toObjectId, list);
    }
    const totals = new Map(cardTotals.map((c) => [c.objectId, c._count._all]));
    const dues = new Map(cardDue.map((c) => [c.objectId, c._count._all]));

    let items = base.map((o) => {
      const l = lessons.get(o.id);
      const applied = appliedProgress(spawnedBy.get(o.id) ?? [], now);
      return {
        id: o.id,
        type: o.type,
        title: o.title,
        excerpt: plainExcerpt(o.description, 200),
        updatedAt: o.updatedAt,
        spaces: o.spaceObjects.map((s) => s.space),
        lessons: l?.count ?? 0,
        lastLessonAt: l?.last ?? null,
        applied,
        cards: { total: totals.get(o.id) ?? 0, due: dues.get(o.id) ?? 0 },
      };
    });

    if (q.has === 'lessons') items = items.filter((i) => i.lessons > 0);
    if (q.has === 'applied') items = items.filter((i) => i.applied.total > 0 && i.applied.done < i.applied.total);
    if (q.has === 'cards') items = items.filter((i) => i.cards.due > 0);

    const sort = q.sort ?? 'updated';
    items.sort((a, b) => {
      if (sort === 'lessons') return b.lessons - a.lessons || b.updatedAt.getTime() - a.updatedAt.getTime();
      if (sort === 'recentLesson') return (b.lastLessonAt?.getTime() ?? -1) - (a.lastLessonAt?.getTime() ?? -1);
      if (sort === 'title') return a.title.localeCompare(b.title, 'vi');
      return b.updatedAt.getTime() - a.updatedAt.getTime();
    });

    const offset = q.offset ?? 0;
    const limit = q.limit ?? 30;
    return { total: items.length, items: items.slice(offset, offset + limit) };
  }
}
