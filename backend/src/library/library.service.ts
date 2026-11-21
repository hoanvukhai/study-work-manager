import { Injectable } from '@nestjs/common';
import { ObjectLifecycle, ObjectType, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AccessService } from '../collab/access.service';
import { plainExcerpt } from '../common/text';
import { LibraryQueryDto } from './dto/library-query.dto';
import { libraryKind } from './kind';

/**
 * Kho ghi chú và Thư viện: Ghi chú hoặc Tài liệu đang hoạt động kèm số thẻ ôn của từng mục (loại chọn bằng `type`).
 * Tài liệu kèm link, số tệp đính kèm và loại (tệp, video, liên kết) để Thư viện chia tab.
 * Nạp theo lô, lọc/sắp xếp/phân trang trong bộ nhớ (tối đa 1.000 mục).
 */
@Injectable()
export class LibraryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
  ) {}

  async list(userId: string, q: LibraryQueryDto, now: Date = new Date()) {
    const sid = q.spaceId;
    const search = q.search?.trim();
    const where: Prisma.ObjectWhereInput = {
      ...(await this.access.ownerFilter(userId, sid)),
      lifecycle: ObjectLifecycle.ACTIVE,
      deletedAt: null,
      type: q.type ?? { in: [ObjectType.NOTE, ObjectType.REFERENCE] },
      ...(sid && { spaceObjects: { some: { spaceId: sid } } }),
      ...(search && {
        OR: [
          { title: { contains: search, mode: 'insensitive' as Prisma.QueryMode } },
          { description: { contains: search, mode: 'insensitive' as Prisma.QueryMode } },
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
        url: true,
        updatedAt: true,
        _count: { select: { attachments: true } },
        spaceObjects: { select: { space: { select: { id: true, name: true, icon: true } } } },
      },
    });
    const base = await this.access.redactSpaces(userId, baseRaw);
    const ids = base.map((o) => o.id);

    const [cardTotals, cardDue] = ids.length
      ? await Promise.all([
          this.prisma.flashcard.groupBy({ by: ['objectId'], where: { userId, objectId: { in: ids } }, _count: { _all: true } }),
          this.prisma.flashcard.groupBy({ by: ['objectId'], where: { userId, objectId: { in: ids }, dueAt: { lte: now } }, _count: { _all: true } }),
        ])
      : [[], []];
    const totals = new Map(cardTotals.map((c) => [c.objectId, c._count._all]));
    const dues = new Map(cardDue.map((c) => [c.objectId, c._count._all]));

    let items = base.map((o) => ({
      id: o.id,
      type: o.type,
      title: o.title,
      excerpt: plainExcerpt(o.description, 200),
      url: o.url,
      attachments: o._count.attachments,
      kind: o.type === ObjectType.REFERENCE ? libraryKind(o.url, o._count.attachments) : null,
      updatedAt: o.updatedAt,
      spaces: o.spaceObjects.map((s) => s.space),
      cards: { total: totals.get(o.id) ?? 0, due: dues.get(o.id) ?? 0 },
    }));

    if (q.kind) items = items.filter((i) => i.kind === q.kind);
    if (q.has === 'cards') items = items.filter((i) => i.cards.due > 0);
    if (q.sort === 'title') items.sort((a, b) => a.title.localeCompare(b.title, 'vi'));

    const offset = q.offset ?? 0;
    const limit = q.limit ?? 30;
    return { total: items.length, items: items.slice(offset, offset + limit) };
  }
}
