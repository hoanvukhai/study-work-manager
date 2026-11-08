import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ObjectLifecycle, ObjectType, Prisma, ReflectionKind, ReflectionSource, RelationType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { KnowledgeService } from '../knowledge/knowledge.service';
import { StudyService } from '../study/study.service';
import { ObjectsService } from '../object/objects.service';
import { APP_TIMEZONE_OFFSET_MIN, toLocalDateKey } from '../common/timezone';
import {
  LESSON_COMBINED_MAX,
  LESSON_MAX,
  NOTE_MAX_AFTER_APPEND,
  PENDING_CANDIDATE_CAP,
  PENDING_WINDOW_DAYS,
  TITLE_MAX,
  UNDO_WINDOW_MINUTES,
} from './constants';
import { appendLesson, buildLessonBody, buildLessonEntry, ExperienceType, removeLessonBlock } from './lesson';
import { truncate } from './reflect-rules';
import { ReflectionContextService } from './reflection-context.service';
import { CreateReflectionDto, ReflectionHistoryQueryDto } from './dto/loop.dto';

const MIN = 60 * 1000;
const DAY = 24 * 3600 * 1000;

/** dd/MM/yyyy theo giờ Việt Nam. */
export function formatVnDate(d: Date): string {
  const [y, m, day] = toLocalDateKey(d).split('-');
  return `${day}/${m}/${y}`;
}

/** Ngày YYYY-MM-DD (giờ VN) → thời điểm UTC 00:00 giờ VN của ngày đó. */
export function vnDayStart(key: string): Date {
  return new Date(Date.parse(`${key}T00:00:00Z`) - APP_TIMEZONE_OFFSET_MIN * MIN);
}

@Injectable()
export class ReflectionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: ReflectionContextService,
    private readonly knowledge: KnowledgeService,
    private readonly study: StudyService,
    private readonly objects: ObjectsService,
  ) {}

  async create(userId: string, dto: CreateReflectionDto, now: Date = new Date()) {
    const object = await this.prisma.object.findFirst({
      where: { id: dto.objectId, userId },
      select: {
        id: true,
        type: true,
        title: true,
        description: true,
        lifecycle: true,
        courseId: true,
        spaceObjects: { select: { spaceId: true } },
      },
    });
    if (!object) throw new NotFoundException('Không tìm thấy mục');
    if (object.lifecycle === ObjectLifecycle.TRASH) throw new BadRequestException('Mục này đang ở Thùng rác');
    if (object.type === ObjectType.NOTE) throw new BadRequestException('Chỉ đúc kết được từ Việc, Sự kiện hoặc Tài liệu');
    const expType = object.type as ExperienceType;
    const source = dto.source ?? ReflectionSource.MANUAL;

    // --- Bỏ qua ---
    if (dto.kind === ReflectionKind.SKIPPED) {
      if (dto.content?.trim()) throw new BadRequestException('Bỏ qua thì không kèm nội dung');
      const row = await this.prisma.reflection.create({
        data: { userId, objectId: object.id, kind: ReflectionKind.SKIPPED, source },
      });
      return {
        reflection: this.shape(row),
        note: null,
        cards: null,
        links: null,
      };
    }

    // --- Ghi bài học ---
    const content = (dto.content ?? '').trim();
    if (content.length < 1 || content.length > LESSON_MAX) throw new BadRequestException('Hãy viết bài học (1–5.000 ký tự)');

    let target: { id: string; title: string; description: string | null } | null = null;
    if (dto.kind === ReflectionKind.APPEND_SOURCE || dto.kind === ReflectionKind.APPEND_OTHER) {
      if (!dto.noteId) throw new BadRequestException('Cần chọn ghi chú để ghi bài học');
      const note = await this.prisma.object.findFirst({
        where: { id: dto.noteId, userId },
        select: { id: true, type: true, title: true, description: true, lifecycle: true },
      });
      if (!note) throw new NotFoundException('Không tìm thấy mục');
      if (note.type !== ObjectType.NOTE || note.lifecycle !== ObjectLifecycle.ACTIVE) {
        throw new BadRequestException('Chỉ ghi được bài học vào Ghi chú đang hoạt động');
      }
      if (dto.kind === ReflectionKind.APPEND_SOURCE) {
        const link = await this.prisma.objectRelation.findFirst({
          where: { fromObjectId: object.id, toObjectId: note.id, relationType: RelationType.SPAWNED_FROM },
          select: { id: true },
        });
        if (!link) throw new BadRequestException('Ghi chú này không phải ghi chú gốc của mục');
      }
      target = { id: note.id, title: note.title, description: note.description };
    }

    const body = buildLessonBody(content, dto.includeObjectNotes ? object.description : null, expType);
    if (body.length > LESSON_COMBINED_MAX) throw new BadRequestException('Bài học kèm ghi chép quá dài (tối đa 10.000 ký tự)');
    const entry = buildLessonEntry({ dateText: formatVnDate(now), type: expType, title: object.title, body });

    const newTitle = truncate(dto.newNoteTitle?.trim() || `Bài học: ${object.title}`, TITLE_MAX);
    const nextDescription = appendLesson(target ? target.description : null, entry);
    if (nextDescription.length > NOTE_MAX_AFTER_APPEND) {
      throw new BadRequestException('Ghi chú quá dài (tối đa 100.000 ký tự) — hãy chọn ghi chú khác hoặc tạo ghi chú mới');
    }

    const result = await this.prisma.$transaction(async (tx) => {
      let noteId: string;
      let noteTitle: string;
      let created = false;
      if (target) {
        await tx.object.update({ where: { id: target.id }, data: { description: nextDescription } });
        noteId = target.id;
        noteTitle = target.title;
      } else {
        const note = await tx.object.create({
          data: { userId, type: ObjectType.NOTE, title: newTitle, description: nextDescription, lifecycle: ObjectLifecycle.ACTIVE, courseId: object.courseId },
        });
        const spaceIds = object.spaceObjects.map((s) => s.spaceId);
        if (spaceIds.length > 0) await tx.spaceObject.createMany({ data: spaceIds.map((spaceId) => ({ spaceId, objectId: note.id })) });
        noteId = note.id;
        noteTitle = note.title;
        created = true;
      }
      const link = await tx.objectRelation.createMany({
        data: [{ fromObjectId: noteId, toObjectId: object.id, relationType: RelationType.LEARNED_FROM }],
        skipDuplicates: true,
      });
      const row = await tx.reflection.create({
        data: { userId, objectId: object.id, noteId, kind: dto.kind, source, content: body },
      });
      return { row, noteId, noteTitle, created, linkCreated: link.count };
    });

    // Ngoài transaction: [[ ]] thành liên kết, "Hỏi :: Đáp" thành thẻ ôn
    await this.knowledge.syncMentions(userId, result.noteId, nextDescription);
    const cards = await this.study.syncCards(userId, result.noteId);
    await this.markReminderRead(userId, object.id);

    return {
      reflection: this.shape(result.row),
      note: { id: result.noteId, title: result.noteTitle, created: result.created },
      cards: { created: cards.created, updated: cards.updated, removed: cards.removed },
      links: { created: result.linkCreated, removed: 0 },
    };
  }

  async undo(userId: string, id: string, now: Date = new Date()) {
    const r = await this.prisma.reflection.findFirst({
      where: { id, userId },
      include: { note: { select: { id: true, description: true, updatedAt: true } } },
    });
    if (!r) throw new NotFoundException('Không tìm thấy bản đúc kết');
    if (now.getTime() - r.createdAt.getTime() > UNDO_WINDOW_MINUTES * MIN) {
      throw new ConflictException(`Đã quá ${UNDO_WINDOW_MINUTES} phút, không hoàn tác được`);
    }

    if (r.kind === ReflectionKind.SKIPPED) {
      await this.prisma.reflection.delete({ where: { id } });
      return { undone: true, kind: r.kind, textRemoved: false, noteTrashed: false, cards: { created: 0, updated: 0, removed: 0 } };
    }

    // Còn bản đúc kết thật nào khác giữa cặp (mục, ghi chú) thì giữ liên kết LEARNED_FROM
    const dropLinkIfLast = async (tx: Prisma.TransactionClient) => {
      if (!r.noteId) return;
      const others = await tx.reflection.count({
        where: { objectId: r.objectId, noteId: r.noteId, kind: { not: ReflectionKind.SKIPPED }, id: { not: r.id } },
      });
      if (others === 0) {
        await tx.objectRelation.deleteMany({
          where: { fromObjectId: r.noteId, toObjectId: r.objectId, relationType: RelationType.LEARNED_FROM },
        });
      }
    };

    if (r.kind === ReflectionKind.NEW_NOTE) {
      if (r.note && r.note.updatedAt.getTime() > r.createdAt.getTime() + 5000) {
        throw new ConflictException('Ghi chú mới đã được sửa — hãy tự chuyển nó vào Thùng rác nếu không cần');
      }
      await this.prisma.$transaction(async (tx) => {
        await tx.reflection.delete({ where: { id } });
        await dropLinkIfLast(tx);
      });
      let trashed = false;
      if (r.noteId && r.note) {
        await this.objects.updateLifecycle(userId, r.noteId, 'TRASH');
        trashed = true;
      }
      return { undone: true, kind: r.kind, textRemoved: trashed, noteTrashed: trashed, cards: { created: 0, updated: 0, removed: 0 } };
    }

    // APPEND_SOURCE / APPEND_OTHER
    if (!r.note || !r.noteId) {
      // Ghi chú đã bị xoá vĩnh viễn: chỉ còn dòng nhật ký để dọn
      await this.prisma.reflection.delete({ where: { id } });
      return { undone: true, kind: r.kind, textRemoved: false, noteTrashed: false, cards: { created: 0, updated: 0, removed: 0 } };
    }
    const removed = removeLessonBlock(r.note.description, r.content ?? '');
    if (!removed.removed) {
      throw new ConflictException('Ghi chú đã được sửa sau khi ghi bài học — hãy tự xoá đoạn này trong ghi chú');
    }
    await this.prisma.$transaction(async (tx) => {
      await tx.object.update({ where: { id: r.noteId! }, data: { description: removed.text || null } });
      await tx.reflection.delete({ where: { id } });
      await dropLinkIfLast(tx);
    });
    await this.knowledge.syncMentions(userId, r.noteId, removed.text || null);
    const cards = await this.study.syncCards(userId, r.noteId);
    return {
      undone: true,
      kind: r.kind,
      textRemoved: true,
      noteTrashed: false,
      cards: { created: cards.created, updated: cards.updated, removed: cards.removed },
    };
  }

  /** Hàng chờ đúc kết (spec L3), kèm Không gian của từng mục. */
  async pending(userId: string, limit = 20, offset = 0, now: Date = new Date(), scope: { spaceId?: string; courseId?: string } = {}) {
    const { total, items } = await this.ctx.pending(userId, {
      sinceDays: PENDING_WINDOW_DAYS,
      cap: PENDING_CANDIDATE_CAP,
      limit,
      offset,
      now,
      ...scope,
    });
    const spaces = items.length
      ? await this.prisma.spaceObject.findMany({
          where: { objectId: { in: items.map((i) => i.id) } },
          select: { objectId: true, space: { select: { id: true, name: true, icon: true } } },
        })
      : [];
    return {
      total,
      items: items.map((i) => ({
        object: {
          id: i.id,
          type: i.ctx.type,
          title: i.ctx.title,
          doneAt: i.doneAt,
          spaces: spaces.filter((s) => s.objectId === i.id).map((s) => s.space),
        },
        reasons: i.eligibility.reasons,
        suggestion: i.suggestion,
      })),
    };
  }

  /** Lịch sử bài học (dòng thời gian). `from`/`to` là ngày giờ VN, gồm cả hai đầu. */
  async list(userId: string, q: ReflectionHistoryQueryDto, now: Date = new Date()) {
    const toKey = q.to ?? toLocalDateKey(now);
    const fromKey = q.from ?? toLocalDateKey(new Date(now.getTime() - 30 * DAY));
    const start = vnDayStart(fromKey);
    const end = new Date(vnDayStart(toKey).getTime() + DAY);

    const where: Prisma.ReflectionWhereInput = {
      userId,
      createdAt: { gte: start, lt: end },
      ...(q.includeSkipped ? {} : { kind: { not: ReflectionKind.SKIPPED } }),
      ...((q.objectType || q.spaceId || q.courseId) && {
        object: {
          ...(q.objectType && { type: q.objectType }),
          ...(q.courseId && { courseId: q.courseId }),
          ...(q.spaceId && { spaceObjects: { some: { spaceId: q.spaceId } } }),
        },
      }),
    };
    const [total, rows] = await Promise.all([
      this.prisma.reflection.count({ where }),
      this.prisma.reflection.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: q.offset ?? 0,
        take: q.limit ?? 50,
        include: { object: { select: { id: true, type: true, title: true } }, note: { select: { id: true, title: true } } },
      }),
    ]);
    return {
      total,
      items: rows.map((r) => ({
        id: r.id,
        kind: r.kind,
        source: r.source,
        createdAt: r.createdAt,
        object: r.object,
        note: r.note,
        content: r.content,
      })),
    };
  }

  private shape(r: { id: string; objectId: string; noteId: string | null; kind: ReflectionKind; source: ReflectionSource; createdAt: Date }) {
    return {
      id: r.id,
      objectId: r.objectId,
      noteId: r.noteId,
      kind: r.kind,
      source: r.source,
      createdAt: r.createdAt,
      undoUntil: new Date(r.createdAt.getTime() + UNDO_WINDOW_MINUTES * MIN),
    };
  }

  /** Đúc kết xong thì thông báo nhắc của mục đó coi như đã đọc. */
  private async markReminderRead(userId: string, objectId: string) {
    await this.prisma.notification.updateMany({
      where: { userId, objectId, type: 'REFLECT_EVENT', isRead: false },
      data: { isRead: true, readAt: new Date() },
    });
  }

  /** A3: nhật ký bài học dạng Markdown (theo ngày giờ VN, cũ → mới) để lưu trữ hoặc đưa vào báo cáo. */
  async exportMarkdown(userId: string, from?: string, to?: string, now: Date = new Date()) {
    const toKey = to ?? toLocalDateKey(now);
    const fromKey = from ?? toLocalDateKey(new Date(now.getTime() - 30 * DAY));
    const rows = await this.prisma.reflection.findMany({
      where: {
        userId,
        kind: { not: ReflectionKind.SKIPPED },
        createdAt: { gte: vnDayStart(fromKey), lt: new Date(vnDayStart(toKey).getTime() + DAY) },
      },
      orderBy: { createdAt: 'asc' },
      take: 2000,
      include: { object: { select: { type: true, title: true } }, note: { select: { title: true } } },
    });
    const dmy = (key: string) => key.split('-').reverse().join('/');
    const NOUN: Record<string, string> = { TASK: 'việc', EVENT: 'sự kiện', REFERENCE: 'tài liệu' };

    const out: string[] = [`# Nhật ký bài học (${dmy(fromKey)} – ${dmy(toKey)})`, ''];
    let day = '';
    for (const r of rows) {
      const key = toLocalDateKey(r.createdAt);
      if (key !== day) {
        day = key;
        out.push(`## ${dmy(key)}`, '');
      }
      out.push(`### Từ ${NOUN[r.object.type] ?? 'mục'}: ${r.object.title}${r.note ? ` → Ghi chú: ${r.note.title}` : ''}`, '', r.content ?? '', '');
    }
    if (rows.length === 0) out.push('_Không có bài học nào trong khoảng này._', '');
    return { filename: `bai-hoc_${fromKey}_${toKey}.md`, text: out.join('\n') };
  }
}
