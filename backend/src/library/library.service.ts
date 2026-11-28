import { Injectable } from '@nestjs/common';
import { ObjectLifecycle, ObjectType, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { readNoteSources } from '../common/note-sources';
import { plainExcerpt } from '../common/text';
import { LibraryQueryDto } from './dto/library-query.dto';
import { diagramExcerpt, diagramPlainText, isDiagramMeta } from './kind';

/** Bỏ dấu tiếng Việt, chữ thường: tìm «giao trinh» ra «Giáo trình». */
export const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

/** Số mục đã nối tối đa gửi kèm mỗi ghi chú (thẻ chỉ hiện vài mục đầu). */
const MAX_LINKS = 3;

/**
 * Kho ghi chú: các ghi chú đang hoạt động kèm số thẻ ôn. Thư viện đã gộp vào Ghi chú (QD-61): ghi chú có nguồn kèm link
 * và loại nguồn (video, liên kết) để khu Ghi chú chia tab Tất cả | Liên kết | Video.
 * Nạp theo lô, lọc/sắp xếp/phân trang trong bộ nhớ (tối đa 1.000 mục).
 */
@Injectable()
export class LibraryService {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  async list(userId: string, q: LibraryQueryDto, now: Date = new Date()) {
    const sid = q.spaceId;
    const search = q.search?.trim();
    const where: Prisma.ObjectWhereInput = {
      userId,
      lifecycle: ObjectLifecycle.ACTIVE,
      deletedAt: null,
      type: ObjectType.NOTE,
      ...(sid && { spaceObjects: { some: { spaceId: sid } } }),
      // Ghi chú nối với đúng một mục (lọc theo việc/sự kiện/bộ thẻ), nối theo cả hai chiều
      ...(q.linkedTo && {
        OR: [{ outgoingRel: { some: { toObjectId: q.linkedTo } } }, { incomingRel: { some: { fromObjectId: q.linkedTo } } }],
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
        body: true,
        url: true,
        metadata: true,
        updatedAt: true,
        spaceObjects: { select: { space: { select: { id: true, name: true, icon: true } } } },
      },
    });
    // Tìm không dấu, không phân biệt hoa thường: lọc trong bộ nhớ (tối đa 1.000 ghi chú)
    const needle = search ? fold(search) : '';
    const base = needle
      ? baseRaw.filter((o) => {
          const text = isDiagramMeta(o.metadata) ? diagramPlainText(o.body) : (o.body ?? '');
          return fold(o.title).includes(needle) || fold(text).includes(needle);
        })
      : baseRaw;
    const ids = base.map((o) => o.id);

    // Mục đã nối (việc, sự kiện, bộ thẻ) của từng ghi chú, mọi loại liên kết, hai chiều
    const rels = ids.length
      ? await this.prisma.objectRelation.findMany({
          where: { OR: [{ fromObjectId: { in: ids } }, { toObjectId: { in: ids } }] },
          select: {
            fromObjectId: true,
            toObjectId: true,
            fromObject: { select: { id: true, type: true, title: true, status: true, lifecycle: true, deletedAt: true, userId: true } },
            toObject: { select: { id: true, type: true, title: true, status: true, lifecycle: true, deletedAt: true, userId: true } },
          },
        })
      : [];
    const idSet = new Set(ids);
    const linkMap = new Map<string, { id: string; type: ObjectType; title: string; status: string | null }[]>();
    for (const r of rels) {
      for (const [noteId, other] of [
        [r.fromObjectId, r.toObject],
        [r.toObjectId, r.fromObject],
      ] as const) {
        if (!idSet.has(noteId) || other.type === ObjectType.NOTE || other.userId !== userId || other.deletedAt || other.lifecycle !== ObjectLifecycle.ACTIVE) continue;
        const list = linkMap.get(noteId) ?? [];
        if (!list.some((x) => x.id === other.id)) list.push({ id: other.id, type: other.type, title: other.title, status: other.status ?? null });
        linkMap.set(noteId, list);
      }
    }

    const [cardTotals, cardDue] = ids.length
      ? await Promise.all([
          // Thẻ tạo từ ghi chú (ghi chú nguồn, QD-66)
          this.prisma.flashcard.groupBy({ by: ['noteId'], where: { userId, deletedAt: null, noteId: { in: ids } }, _count: { _all: true } }),
          this.prisma.flashcard.groupBy({ by: ['noteId'], where: { userId, deletedAt: null, noteId: { in: ids }, dueAt: { lte: now } }, _count: { _all: true } }),
        ])
      : [[], []];
    const totals = new Map(cardTotals.map((c) => [c.noteId, c._count._all]));
    const dues = new Map(cardDue.map((c) => [c.noteId, c._count._all]));

    let items = base.map((o) => {
      const kind: 'diagram' | null = isDiagramMeta(o.metadata) ? 'diagram' : null;
      const sources = kind === 'diagram' ? [] : readNoteSources(o.url, o.metadata);
      return {
        id: o.id,
        type: o.type,
        title: o.title,
        excerpt: kind === 'diagram' ? diagramExcerpt(o.body, 200) : plainExcerpt(o.body, 200),
        url: sources[0] ?? o.url,
        sources,
        kind,
        updatedAt: o.updatedAt,
        spaces: o.spaceObjects.map((s) => s.space),
        cards: { total: totals.get(o.id) ?? 0, due: dues.get(o.id) ?? 0 },
        linkCount: linkMap.get(o.id)?.length ?? 0,
        links: (linkMap.get(o.id) ?? []).slice(0, MAX_LINKS),
      };
    });

    if (q.link) {
      const typeOf: Record<string, ObjectType> = { task: ObjectType.TASK, event: ObjectType.EVENT, deck: ObjectType.DECK };
      items = items.filter((i) => {
        const all = linkMap.get(i.id) ?? [];
        return q.link === 'none' ? all.length === 0 : all.some((l) => l.type === typeOf[q.link!]);
      });
    }

    if (q.kind) {
      items = items.filter((i) =>
        q.kind === 'diagram' ? i.kind === 'diagram' : q.kind === 'link' ? i.kind === null && i.sources.length > 0 : i.kind === null,
      );
    }
    if (q.has === 'cards') items = items.filter((i) => i.cards.due > 0);
    if (q.has === 'source') items = items.filter((i) => i.sources.length > 0);
    if (q.sort === 'title') items.sort((a, b) => a.title.localeCompare(b.title, 'vi'));

    const offset = q.offset ?? 0;
    const limit = q.limit ?? 30;
    return { total: items.length, items: items.slice(offset, offset + limit) };
  }
}
