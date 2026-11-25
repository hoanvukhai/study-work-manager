import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ObjectLifecycle, ObjectType, Prisma, RelationType, TaskStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { localDateKeyDaysAgo, startOfLocalDay, toLocalDateKey } from '../common/timezone';
import { computeStreak, MAX_BACK, MAX_FRONT, parseCards } from './cards';
import { Grade, previewMinutes, reviewCard } from './sm2';
import { LEARNED_DAYS, MAX_BULK_CARDS, NEW_CARDS_PER_DAY } from './limits';

/** Ghi chú liên quan tới việc có hạn trong khoảng này thì thẻ của nó được ưu tiên ôn trước. */
const CONTEXT_WINDOW_DAYS = 3;
const DAY = 24 * 3600 * 1000;

/** Thẻ mới: chưa ôn lần nào. Thẻ vừa quên (học lại) đã có lần ôn nên không tính là mới. */
const NEW_CARD: Prisma.FlashcardWhereInput = { repetitions: 0, lastReviewedAt: null };
const SEEN_CARD: Prisma.FlashcardWhereInput = { OR: [{ repetitions: { gt: 0 } }, { lastReviewedAt: { not: null } }] };

type Scope = { spaceId?: string; deckId?: string };

/** Bộ thẻ đang dùng (không ở Thùng rác) của người dùng, theo Không gian hoặc một bộ. */
function deckWhere(userId: string, scope: Scope = {}): Prisma.ObjectWhereInput {
  return {
    userId,
    type: ObjectType.DECK,
    lifecycle: ObjectLifecycle.ACTIVE,
    deletedAt: null,
    ...(scope.deckId && { id: scope.deckId }),
    ...(scope.spaceId && { spaceObjects: { some: { spaceId: scope.spaceId } } }),
  };
}

function sessionInSpace(spaceId: string): Prisma.StudySessionWhereInput {
  return { OR: [{ spaceId }, { spaceId: null, object: { spaceObjects: { some: { spaceId } } } }] };
}

/** Thẻ còn dùng (chưa xoá) của các bộ trên. */
function cardWhere(userId: string, scope: Scope = {}): Prisma.FlashcardWhereInput {
  return { userId, deletedAt: null, deck: deckWhere(userId, scope) };
}

function cleanSide(text: unknown, max: number, label: string): string {
  const t = typeof text === 'string' ? text.trim() : '';
  if (!t) throw new BadRequestException(`${label} không được để trống`);
  if (t.length > max) throw new BadRequestException(`${label} tối đa ${max} ký tự`);
  return t;
}

const CARD_SELECT = {
  id: true,
  front: true,
  back: true,
  noteId: true,
  dueAt: true,
  intervalDays: true,
  repetitions: true,
  lastReviewedAt: true,
  createdAt: true,
  note: { select: { id: true, title: true, lifecycle: true } },
} satisfies Prisma.FlashcardSelect;

type CardRow = Prisma.FlashcardGetPayload<{ select: typeof CARD_SELECT }>;

function cardOut(c: CardRow) {
  return {
    id: c.id,
    front: c.front,
    back: c.back,
    // Ghi chú nguồn đã vào Thùng rác thì không mở được: coi như không có
    noteId: c.note && c.note.lifecycle === ObjectLifecycle.ACTIVE ? c.note.id : null,
    noteTitle: c.note && c.note.lifecycle === ObjectLifecycle.ACTIVE ? c.note.title : null,
    dueAt: c.dueAt,
    intervalDays: c.intervalDays,
    isNew: c.repetitions === 0 && !c.lastReviewedAt,
    learned: c.intervalDays >= LEARNED_DAYS,
  };
}

@Injectable()
export class StudyService {
  constructor(private readonly prisma: PrismaService) {}

  // ---------------------------------------------------------------- Bộ thẻ, thẻ (QD-66)

  /** Bộ thẻ của Không gian, kèm số thẻ, số đến hạn, số mới, số đã thuộc. Sửa gần đây lên trước. */
  async listDecks(userId: string, scope: { spaceId?: string } = {}, now: Date = new Date()) {
    const decks = await this.prisma.object.findMany({
      where: deckWhere(userId, scope),
      orderBy: { updatedAt: 'desc' },
      select: { id: true, title: true, updatedAt: true },
    });
    if (decks.length === 0) return [];
    const cards = await this.prisma.flashcard.findMany({
      where: { userId, deletedAt: null, deckId: { in: decks.map((d) => d.id) } },
      select: { deckId: true, repetitions: true, lastReviewedAt: true, dueAt: true, intervalDays: true },
    });
    const stats = new Map(decks.map((d) => [d.id, { total: 0, due: 0, newCount: 0, learned: 0 }]));
    for (const c of cards) {
      const s = stats.get(c.deckId)!;
      s.total += 1;
      const isNew = c.repetitions === 0 && !c.lastReviewedAt;
      if (isNew) s.newCount += 1;
      else if (c.dueAt <= now) s.due += 1;
      if (c.intervalDays >= LEARNED_DAYS) s.learned += 1;
    }
    return decks.map((d) => ({ ...d, ...stats.get(d.id)! }));
  }

  private async ownDeck(userId: string, deckId: string) {
    // Không lọc deletedAt để vẫn mở được bộ trong Thùng rác (chỉ xem) và báo 400 thay vì 404 khi thêm thẻ (HC-1)
    const deck = await this.prisma.object.findFirst({
      where: { id: deckId, userId, type: ObjectType.DECK },
      select: { id: true, title: true, lifecycle: true, spaceObjects: { select: { spaceId: true } } },
    });
    if (!deck) throw new NotFoundException('Không tìm thấy bộ thẻ');
    return deck;
  }

  /** Một bộ thẻ và các thẻ của nó (theo thứ tự thêm). */
  async getDeck(userId: string, deckId: string, now: Date = new Date()) {
    const deck = await this.ownDeck(userId, deckId);
    const cards = await this.prisma.flashcard.findMany({
      where: { deckId, userId, deletedAt: null },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      select: CARD_SELECT,
    });
    const out = cards.map(cardOut);
    return {
      id: deck.id,
      title: deck.title,
      lifecycle: deck.lifecycle,
      spaceId: deck.spaceObjects[0]?.spaceId ?? null,
      total: out.length,
      newCount: out.filter((c) => c.isNew).length,
      due: out.filter((c) => !c.isNew && c.dueAt <= now).length,
      learned: out.filter((c) => c.learned).length,
      cards: out,
    };
  }

  private async assertNote(userId: string, noteId: string | null | undefined) {
    if (!noteId) return;
    const note = await this.prisma.object.findFirst({ where: { id: noteId, userId, type: ObjectType.NOTE, deletedAt: null }, select: { id: true } });
    if (!note) throw new NotFoundException('Không tìm thấy ghi chú nguồn');
  }

  /** Thêm một hoặc nhiều thẻ (dán nhiều dòng). Giữ đúng thứ tự đã gõ. */
  async addCards(userId: string, deckId: string, input: { front: string; back: string; noteId?: string | null }[]) {
    const deck = await this.ownDeck(userId, deckId);
    if (deck.lifecycle !== ObjectLifecycle.ACTIVE) throw new BadRequestException('Bộ thẻ đang ở Thùng rác');
    if (input.length === 0) throw new BadRequestException('Chưa có thẻ nào để thêm');
    if (input.length > MAX_BULK_CARDS) throw new BadRequestException(`Mỗi lần thêm tối đa ${MAX_BULK_CARDS} thẻ`);
    const rows = input.map((c, i) => ({
      front: cleanSide(c.front, MAX_FRONT, i === 0 && input.length === 1 ? 'Mặt trước' : `Mặt trước (thẻ ${i + 1})`),
      back: cleanSide(c.back, MAX_BACK, i === 0 && input.length === 1 ? 'Mặt sau' : `Mặt sau (thẻ ${i + 1})`),
      noteId: c.noteId ?? null,
    }));
    for (const id of new Set(rows.map((r) => r.noteId).filter((x): x is string => !!x))) await this.assertNote(userId, id);
    // Cùng một lần thêm: lệch nhau 1 mili giây để giữ thứ tự khi xếp theo lúc tạo
    const base = Date.now();
    const created = await this.prisma.flashcard.createManyAndReturn({
      data: rows.map((r, i) => ({ userId, deckId, front: r.front, back: r.back, noteId: r.noteId, createdAt: new Date(base + i) })),
      select: CARD_SELECT,
    });
    await this.touchDeck(deckId);
    return { created: created.length, cards: created.map(cardOut) };
  }

  private async ownCard(userId: string, cardId: string) {
    const card = await this.prisma.flashcard.findFirst({ where: { id: cardId, userId }, select: { id: true, deckId: true, deletedAt: true } });
    if (!card) throw new NotFoundException('Không tìm thấy thẻ');
    return card;
  }

  /** Sửa mặt trước, mặt sau (đảo mặt là gửi hai mặt đổi chỗ). Lịch ôn giữ nguyên. */
  async updateCard(userId: string, cardId: string, dto: { front?: string; back?: string }) {
    const card = await this.ownCard(userId, cardId);
    if (card.deletedAt) throw new BadRequestException('Thẻ đã bị xoá');
    const data: Prisma.FlashcardUpdateInput = {
      ...(dto.front !== undefined && { front: cleanSide(dto.front, MAX_FRONT, 'Mặt trước') }),
      ...(dto.back !== undefined && { back: cleanSide(dto.back, MAX_BACK, 'Mặt sau') }),
    };
    const updated = await this.prisma.flashcard.update({ where: { id: cardId }, data, select: CARD_SELECT });
    await this.touchDeck(card.deckId);
    return cardOut(updated);
  }

  /** Xoá thẻ: đánh dấu, khôi phục được (Hoàn tác). Xoá hẳn khi xoá hẳn bộ thẻ. */
  async removeCard(userId: string, cardId: string) {
    const card = await this.ownCard(userId, cardId);
    await this.prisma.flashcard.update({ where: { id: cardId }, data: { deletedAt: new Date() } });
    await this.touchDeck(card.deckId);
    return { id: cardId };
  }

  async restoreCard(userId: string, cardId: string) {
    const card = await this.ownCard(userId, cardId);
    const restored = await this.prisma.flashcard.update({ where: { id: cardId }, data: { deletedAt: null }, select: CARD_SELECT });
    await this.touchDeck(card.deckId);
    return cardOut(restored);
  }

  /** Bộ thẻ vừa có thay đổi lên đầu danh sách «sửa gần đây». */
  private touchDeck(deckId: string) {
    return this.prisma.object.update({ where: { id: deckId }, data: { updatedAt: new Date() } });
  }

  /**
   * Nhập tệp .md (vd từ Obsidian): các dòng «Câu hỏi :: Trả lời» của ghi chú vừa nhập thành thẻ trong một bộ cùng tên,
   * cùng Không gian, nối với ghi chú đó. Ghi chú không có dòng nào như vậy thì thôi. Chỉ dùng khi nhập; gõ trong app
   * không còn cú pháp này (QD-53).
   */
  async importCardsFromNote(userId: string, noteId: string) {
    const note = await this.prisma.object.findFirst({
      where: { id: noteId, userId, type: ObjectType.NOTE },
      select: { id: true, title: true, body: true, spaceObjects: { select: { spaceId: true } } },
    });
    if (!note) return { created: 0 };
    const parsed = parseCards(note.body);
    if (parsed.length === 0) return { created: 0 };
    const spaceId = note.spaceObjects[0]?.spaceId;
    const deck = await this.prisma.$transaction(async (tx) => {
      const d = await tx.object.create({ data: { userId, type: ObjectType.DECK, title: note.title, lifecycle: ObjectLifecycle.ACTIVE } });
      if (spaceId) await tx.spaceObject.create({ data: { spaceId, objectId: d.id } });
      await tx.objectRelation.create({ data: { fromObjectId: d.id, toObjectId: note.id, relationType: RelationType.RELATES_TO } });
      return d;
    });
    const base = Date.now();
    const res = await this.prisma.flashcard.createMany({
      data: parsed.map((p, i) => ({ userId, deckId: deck.id, noteId: note.id, front: p.front, back: p.back, createdAt: new Date(base + i) })),
    });
    return { created: res.count, deckId: deck.id };
  }

  // ---------------------------------------------------------------- Ôn hôm nay

  /** Số thẻ mới đã đưa vào ôn hôm nay (lần ôn đầu tiên rơi vào hôm nay) trong phạm vi. */
  private async newIntroducedToday(userId: string, scope: Scope, now: Date) {
    const rows = await this.prisma.flashcardReview.groupBy({
      by: ['cardId'],
      where: { userId, card: { deck: deckWhere(userId, { spaceId: scope.spaceId }) } },
      having: { reviewedAt: { _min: { gte: startOfLocalDay(now) } } },
    });
    return rows.length;
  }

  /** Còn được đưa bao nhiêu thẻ mới hôm nay (giới hạn tính theo Không gian, ôn một bộ cũng dùng chung giới hạn). */
  private async newRemaining(userId: string, scope: Scope, now: Date) {
    return Math.max(0, NEW_CARDS_PER_DAY - (await this.newIntroducedToday(userId, scope, now)));
  }

  /** Số thẻ cần ôn hôm nay: thẻ đã học đến hạn + thẻ mới trong giới hạn còn lại. */
  async countDue(userId: string, scope: Scope = {}, now: Date = new Date()) {
    const [reviewDue, newAvailable, remaining] = await Promise.all([
      this.prisma.flashcard.count({ where: { ...cardWhere(userId, scope), ...SEEN_CARD, dueAt: { lte: now } } }),
      this.prisma.flashcard.count({ where: { ...cardWhere(userId, scope), ...NEW_CARD } }),
      this.newRemaining(userId, scope, now),
    ]);
    return { reviewDue, newAvailable, newToday: Math.min(newAvailable, remaining), total: reviewDue + Math.min(newAvailable, remaining) };
  }

  /**
   * Thẻ cần ôn: thẻ đã học đến hạn trước (thẻ của ghi chú đang nối với việc sắp đến hạn trong 3 ngày lên đầu, vd sắp
   * làm «Viết module Auth» thì ôn ghi chú JWT trước), rồi tới thẻ mới theo thứ tự thêm, trong giới hạn mỗi ngày.
   */
  async getDue(userId: string, limit = 20, now: Date = new Date(), scope: Scope = {}) {
    const remaining = await this.newRemaining(userId, scope, now);
    const [seen, fresh, totalCards] = await Promise.all([
      this.prisma.flashcard.findMany({
        where: { ...cardWhere(userId, scope), ...SEEN_CARD, dueAt: { lte: now } },
        orderBy: { dueAt: 'asc' },
        take: 200,
        select: { ...CARD_SELECT, deckId: true, deck: { select: { title: true } }, easeFactor: true },
      }),
      remaining > 0
        ? this.prisma.flashcard.findMany({
            where: { ...cardWhere(userId, scope), ...NEW_CARD },
            orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
            take: remaining,
            select: { ...CARD_SELECT, deckId: true, deck: { select: { title: true } }, easeFactor: true },
          })
        : Promise.resolve([]),
      this.prisma.flashcard.count({ where: cardWhere(userId, scope) }),
    ]);

    const context = await this.contextReasons(userId, [...seen, ...fresh], now);
    const decorate = (c: (typeof seen)[number]) => ({
      ...cardOut(c),
      deckId: c.deckId,
      deckTitle: c.deck.title,
      contextReason: context.get(c.id) ?? null,
      previewMinutes: previewMinutes(c, now),
    });
    const reviews = seen.map(decorate).sort((a, b) => {
      if (!!a.contextReason !== !!b.contextReason) return a.contextReason ? -1 : 1;
      return a.dueAt.getTime() - b.dueAt.getTime();
    });
    const cards = [...reviews, ...fresh.map(decorate)];
    return { dueCount: cards.length, newToday: fresh.length, newLimit: NEW_CARDS_PER_DAY, totalCards, cards: cards.slice(0, limit) };
  }

  async review(userId: string, cardId: string, grade: Grade, now: Date = new Date()) {
    const card = await this.prisma.flashcard.findFirst({ where: { id: cardId, ...cardWhere(userId) } });
    if (!card) throw new NotFoundException('Không tìm thấy thẻ');

    const next = reviewCard(card, grade, now);
    const [updated] = await this.prisma.$transaction([
      this.prisma.flashcard.update({
        where: { id: cardId },
        data: {
          easeFactor: next.easeFactor,
          intervalDays: next.intervalDays,
          repetitions: next.repetitions,
          dueAt: next.dueAt,
          lastReviewedAt: now,
        },
      }),
      this.prisma.flashcardReview.create({
        data: {
          cardId,
          userId,
          grade,
          intervalAfter: next.intervalDays,
          easeAfter: next.easeFactor,
          reviewedAt: now,
        },
      }),
    ]);

    return {
      id: updated.id,
      intervalDays: updated.intervalDays,
      easeFactor: updated.easeFactor,
      repetitions: updated.repetitions,
      dueAt: updated.dueAt,
    };
  }

  async createSession(userId: string, minutes: number, objectId?: string, spaceId?: string) {
    if (spaceId) {
      const space = await this.prisma.space.findFirst({ where: { id: spaceId, userId, deletedAt: null }, select: { id: true } });
      if (!space) throw new NotFoundException('Không tìm thấy Không gian');
    }
    let resolvedSpaceId: string | null = spaceId ?? null;
    if (objectId) {
      const obj = await this.prisma.object.findFirst({
        where: { id: objectId, userId },
        select: { id: true, spaceObjects: { select: { spaceId: true }, take: 1 } },
      });
      if (!obj) throw new NotFoundException('Không tìm thấy mục đã chọn');
      if (!resolvedSpaceId) resolvedSpaceId = obj.spaceObjects[0]?.spaceId ?? null;
    }
    return this.prisma.studySession.create({
      data: { userId, minutes, objectId: objectId ?? null, spaceId: resolvedSpaceId },
      select: { id: true, minutes: true, objectId: true, spaceId: true, createdAt: true },
    });
  }

  /** Danh sách phiên tập trung trong khoảng thời gian (mặc định hôm nay theo giờ Việt Nam, mới nhất trước). */
  async listSessions(userId: string, query: { spaceId?: string; from?: string; to?: string } = {}, now: Date = new Date()) {
    const dayStart = startOfLocalDay(now);
    const from = query.from ? new Date(query.from) : dayStart;
    const to = query.to ? new Date(query.to) : new Date(dayStart.getTime() + DAY);
    if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) {
      throw new BadRequestException('Khoảng thời gian không hợp lệ');
    }
    const rows = await this.prisma.studySession.findMany({
      where: { userId, createdAt: { gte: from, lt: to }, ...(query.spaceId && sessionInSpace(query.spaceId)) },
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: { id: true, minutes: true, createdAt: true, object: { select: { id: true, type: true, title: true } } },
    });
    return rows.map((s) => ({
      id: s.id,
      minutes: s.minutes,
      createdAt: s.createdAt,
      object: s.object ? { id: s.object.id, type: s.object.type, title: s.object.title } : null,
    }));
  }

  /** Thời gian tập trung đã gắn với một mục (Y-05, 24/11): khung chi tiết của việc ghi «Đã tập trung …». */
  async focusOf(userId: string, objectId: string) {
    const obj = await this.prisma.object.findFirst({ where: { id: objectId, userId }, select: { id: true } });
    if (!obj) throw new NotFoundException('Không tìm thấy mục');
    const agg = await this.prisma.studySession.aggregate({
      where: { userId, objectId },
      _sum: { minutes: true },
      _count: { _all: true },
      _max: { createdAt: true },
    });
    return { minutes: agg._sum.minutes ?? 0, sessions: agg._count._all, lastAt: agg._max.createdAt };
  }

  async getStats(userId: string, now: Date = new Date(), scope: { spaceId?: string } = {}) {
    const since = startOfLocalDay(new Date(now.getTime() - 59 * DAY));

    const [reviews, sessions, due, totalCards] = await Promise.all([
      this.prisma.flashcardReview.findMany({
        where: { userId, reviewedAt: { gte: since }, ...(scope.spaceId && { card: { deck: { spaceObjects: { some: { spaceId: scope.spaceId } } } } }) },
        select: { reviewedAt: true },
      }),
      // Phiên thuộc Không gian (phiên cũ chưa có spaceId thì suy từ Không gian của mục, QD-86)
      this.prisma.studySession.findMany({
        where: { userId, createdAt: { gte: since }, ...(scope.spaceId && sessionInSpace(scope.spaceId)) },
        select: { createdAt: true, minutes: true },
      }),
      this.countDue(userId, scope, now),
      this.prisma.flashcard.count({ where: cardWhere(userId, scope) }),
    ]);

    const reviewsByDay = new Map<string, number>();
    const minutesByDay = new Map<string, number>();
    for (const r of reviews) {
      const k = toLocalDateKey(r.reviewedAt);
      reviewsByDay.set(k, (reviewsByDay.get(k) ?? 0) + 1);
    }
    for (const s of sessions) {
      const k = toLocalDateKey(s.createdAt);
      minutesByDay.set(k, (minutesByDay.get(k) ?? 0) + s.minutes);
    }

    const today = toLocalDateKey(now);
    const activeDays = new Set<string>([...reviewsByDay.keys(), ...minutesByDay.keys()]);

    const last7 = Array.from({ length: 7 }, (_, i) => localDateKeyDaysAgo(now, 6 - i)).map((date) => ({
      date,
      reviews: reviewsByDay.get(date) ?? 0,
      minutes: minutesByDay.get(date) ?? 0,
    }));

    return {
      dueNow: due.total,
      newToday: due.newToday,
      totalCards,
      reviewedToday: reviewsByDay.get(today) ?? 0,
      minutesToday: minutesByDay.get(today) ?? 0,
      minutesWeek: last7.reduce((sum, d) => sum + d.minutes, 0),
      streakDays: computeStreak(activeDays, today),
      last7Days: last7,
    };
  }

  /** Số thẻ cần ôn hôm nay theo từng Không gian (của mình) đang bật Học tập. */
  async dueBySpace(userId: string, now: Date = new Date()) {
    const spaces = await this.prisma.space.findMany({
      where: { userId, deletedAt: null, archivedAt: null },
      select: { id: true, name: true, icon: true, settings: true },
    });
    const study = spaces.filter((sp) => (sp.settings as Record<string, unknown> | null)?.enableReview === true);
    const out = await Promise.all(
      study.map(async (sp) => ({ spaceId: sp.id, name: sp.name, icon: sp.icon, dueNow: (await this.countDue(userId, { spaceId: sp.id }, now)).total })),
    );
    return out.filter((s) => s.dueNow > 0).sort((a, b) => b.dueNow - a.dueNow);
  }

  /**
   * Thẻ nào nên ôn trước vì ghi chú của nó đang nối với một việc chưa xong, có hạn trong 3 ngày tới. Ghi chú của thẻ là
   * ghi chú nguồn của thẻ, hoặc các ghi chú nối với bộ thẻ. Trả về mã thẻ → lý do.
   */
  private async contextReasons(userId: string, cards: { id: string; noteId: string | null; deckId: string }[], now: Date) {
    const out = new Map<string, string>();
    if (cards.length === 0) return out;
    const soon = new Date(now.getTime() + CONTEXT_WINDOW_DAYS * DAY);
    const openSoonTask: Prisma.ObjectWhereInput = {
      type: ObjectType.TASK,
      userId,
      lifecycle: ObjectLifecycle.ACTIVE,
      deletedAt: null,
      status: { notIn: [TaskStatus.DONE, TaskStatus.CANCELLED] },
      dueDate: { lte: soon },
    };
    const note: Prisma.ObjectWhereInput = { type: ObjectType.NOTE, userId, lifecycle: ObjectLifecycle.ACTIVE, deletedAt: null };
    const taskByNote = new Map<string, string>();
    const rels = await this.prisma.objectRelation.findMany({
      where: { OR: [{ fromObject: note, toObject: openSoonTask }, { fromObject: openSoonTask, toObject: note }] },
      select: { fromObject: { select: { id: true, type: true, title: true } }, toObject: { select: { id: true, type: true, title: true } } },
    });
    for (const r of rels) {
      const noteSide = r.fromObject.type === ObjectType.NOTE ? r.fromObject : r.toObject;
      const taskSide = r.fromObject.type === ObjectType.TASK ? r.fromObject : r.toObject;
      if (!taskByNote.has(noteSide.id)) taskByNote.set(noteSide.id, taskSide.title);
    }
    if (taskByNote.size === 0) return out;

    // Ghi chú nối với từng bộ thẻ
    const deckIds = [...new Set(cards.map((c) => c.deckId))];
    const deckRels = await this.prisma.objectRelation.findMany({
      where: { OR: [{ fromObjectId: { in: deckIds }, toObjectId: { in: [...taskByNote.keys()] } }, { toObjectId: { in: deckIds }, fromObjectId: { in: [...taskByNote.keys()] } }] },
      select: { fromObjectId: true, toObjectId: true },
    });
    const taskByDeck = new Map<string, string>();
    for (const r of deckRels) {
      const deckId = deckIds.includes(r.fromObjectId) ? r.fromObjectId : r.toObjectId;
      const noteId = deckId === r.fromObjectId ? r.toObjectId : r.fromObjectId;
      if (!taskByDeck.has(deckId)) taskByDeck.set(deckId, taskByNote.get(noteId)!);
    }
    for (const c of cards) {
      const task = (c.noteId && taskByNote.get(c.noteId)) || taskByDeck.get(c.deckId);
      if (task) out.set(c.id, `Liên quan tới việc "${task}" sắp đến hạn`);
    }
    return out;
  }
}
