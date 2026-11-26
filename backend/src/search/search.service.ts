import { Injectable, NotFoundException } from '@nestjs/common';
import { ObjectLifecycle, ObjectType, TaskStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { stripMarkdown } from '../common/text';
import { diagramPlainText, isDiagramMeta } from '../library/kind';
import { scoreText } from './match';

export type SearchGroupType = 'TASK' | 'NOTE' | 'EVENT' | 'DECK' | 'CARD';

export interface SearchResultItem {
  id: string;
  title: string;
  snippet?: string;
  deckId?: string;
  deckTitle?: string;
  status?: TaskStatus;
}

export interface SearchGroup {
  type: SearchGroupType;
  total: number;
  items: SearchResultItem[];
}

const GROUP_ORDER: SearchGroupType[] = ['TASK', 'NOTE', 'EVENT', 'DECK', 'CARD'];
const MAX_PER_GROUP = 8;
const MAX_SCAN = 3000;

interface RankedItem {
  item: SearchResultItem;
  score: number;
  updatedAt: number;
}

/**
 * Tìm kiếm toàn Không gian trong bộ nhớ (QD-91): nạp mục đang dùng + thẻ của các bộ trong Không gian,
 * so khớp không dấu bằng hàm thuần (tối đa 8 mục mỗi nhóm, thứ tự Việc · Ghi chú · Sự kiện · Bộ thẻ · Thẻ).
 */
@Injectable()
export class SearchService {
  constructor(private readonly prisma: PrismaService) {}

  async searchInSpace(userId: string, spaceId: string, q: string): Promise<{ groups: SearchGroup[] }> {
    const space = await this.prisma.space.findFirst({
      where: { id: spaceId, userId, deletedAt: null },
      select: { id: true },
    });
    if (!space) throw new NotFoundException('Không tìm thấy Không gian');

    const [objects, cards] = await Promise.all([
      this.prisma.object.findMany({
        where: {
          userId,
          lifecycle: ObjectLifecycle.ACTIVE,
          deletedAt: null,
          spaceObjects: { some: { spaceId } },
        },
        orderBy: { updatedAt: 'desc' },
        take: MAX_SCAN,
        select: {
          id: true,
          type: true,
          title: true,
          body: true,
          metadata: true,
          status: true,
          dueDate: true,
          startAt: true,
          updatedAt: true,
        },
      }),
      this.prisma.flashcard.findMany({
        where: {
          userId,
          deletedAt: null,
          deck: {
            userId,
            type: ObjectType.DECK,
            lifecycle: ObjectLifecycle.ACTIVE,
            deletedAt: null,
            spaceObjects: { some: { spaceId } },
          },
        },
        orderBy: { updatedAt: 'desc' },
        take: MAX_SCAN,
        select: {
          id: true,
          front: true,
          back: true,
          deckId: true,
          updatedAt: true,
          deck: { select: { title: true } },
        },
      }),
    ]);

    const buckets = new Map<SearchGroupType, RankedItem[]>(GROUP_ORDER.map((t) => [t, []]));

    for (const o of objects) {
      const content = isDiagramMeta(o.metadata) ? diagramPlainText(o.body) : stripMarkdown(o.body);
      const m = scoreText(o.title, content, q);
      if (!m) continue;
      const item: SearchResultItem = {
        id: o.id,
        title: o.title,
        ...(m.snippet ? { snippet: m.snippet } : {}),
        ...(o.type === ObjectType.TASK ? { status: o.status ?? undefined } : {}),
      };
      buckets.get(o.type as SearchGroupType)!.push({ item, score: m.score, updatedAt: o.updatedAt.getTime() });
    }

    const cardBucket = buckets.get('CARD')!;
    for (const c of cards) {
      const m = scoreText(c.front, c.back, q);
      if (!m) continue;
      cardBucket.push({
        item: {
          id: c.id,
          title: c.front,
          deckId: c.deckId,
          deckTitle: c.deck.title,
          ...(m.snippet ? { snippet: m.snippet } : {}),
        },
        score: m.score,
        updatedAt: c.updatedAt.getTime(),
      });
    }

    const groups: SearchGroup[] = [];
    for (const type of GROUP_ORDER) {
      const list = buckets.get(type)!;
      if (list.length === 0) continue;
      list.sort((a, b) => b.score - a.score || b.updatedAt - a.updatedAt);
      groups.push({
        type,
        total: list.length,
        items: list.slice(0, MAX_PER_GROUP).map((r) => r.item),
      });
    }

    return { groups };
  }
}
