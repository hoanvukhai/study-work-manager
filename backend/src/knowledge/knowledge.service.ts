import { Injectable } from '@nestjs/common';
import { ObjectLifecycle, ObjectType, Prisma, RelationType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { parseMentions } from './mentions';

/** Số nút tối đa trả về cho bản đồ (giữ giao diện mượt). */
export const MAX_GRAPH_NODES = 400;

@Injectable()
export class KnowledgeService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Khi nhập tệp `.md` (vd từ Obsidian): biến các nhắc `[[Tiêu đề]]` thành liên kết thường (RELATES_TO, auto = false)
   * tới ghi chú cùng tiêu đề của chính người dùng. Chỉ thêm, không xoá; không nối với chính mình, mục trong Thùng rác
   * hay mục không phải ghi chú. Từ QD-53, lưu nội dung không còn tự nối: liên kết do người dùng tự đặt.
   */
  async linkMentions(userId: string, objectId: string, description: string | null | undefined) {
    const titles = parseMentions(description);
    if (titles.length === 0) return { created: 0 };
    const found = await this.prisma.object.findMany({
      where: {
        userId,
        type: ObjectType.NOTE,
        id: { not: objectId },
        lifecycle: { not: ObjectLifecycle.TRASH },
        deletedAt: null,
        OR: titles.map((t) => ({ title: { equals: t, mode: 'insensitive' as Prisma.QueryMode } })),
      },
      select: { id: true, title: true },
      orderBy: { updatedAt: 'desc' },
    });
    // Trùng tiêu đề: lấy ghi chú mới cập nhật nhất cho mỗi tiêu đề
    const byTitle = new Map<string, string>();
    for (const o of found) {
      const key = o.title.toLowerCase();
      if (!byTitle.has(key)) byTitle.set(key, o.id);
    }
    const targetIds = [...new Set(titles.map((t) => byTitle.get(t.toLowerCase())).filter((x): x is string => !!x))];
    if (targetIds.length === 0) return { created: 0 };
    const res = await this.prisma.objectRelation.createMany({
      data: targetIds.map((toObjectId) => ({ fromObjectId: objectId, toObjectId, relationType: RelationType.RELATES_TO })),
      skipDuplicates: true,
    });
    return { created: res.count };
  }

  /** Dữ liệu cho bản đồ: các mục đang hoạt động (có thể chỉ một loại, vd ghi chú) và liên kết giữa chúng. */
  async getGraph(userId: string, spaceId?: string, type?: ObjectType) {
    const sid = spaceId;
    const raw = await this.prisma.object.findMany({
      where: {
        userId,
        lifecycle: ObjectLifecycle.ACTIVE,
        deletedAt: null,
        ...(sid && { spaceObjects: { some: { spaceId: sid } } }),
        ...(type && { type }),
      },
      orderBy: { updatedAt: 'desc' },
      take: MAX_GRAPH_NODES + 1,
      select: {
        id: true,
        userId: true,
        type: true,
        title: true,
        status: true,
        spaceObjects: { select: { spaceId: true } },
      },
    });
    const objects = raw;

    const truncated = objects.length > MAX_GRAPH_NODES;
    const nodes = objects.slice(0, MAX_GRAPH_NODES);
    const ids = nodes.map((n) => n.id);

    const relations = ids.length
      ? await this.prisma.objectRelation.findMany({
          where: { fromObjectId: { in: ids }, toObjectId: { in: ids } },
          select: { id: true, fromObjectId: true, toObjectId: true, relationType: true, auto: true },
        })
      : [];

    return {
      truncated,
      nodes: nodes.map((n) => ({
        id: n.id,
        type: n.type,
        title: n.title,
        status: n.status,
        spaceIds: n.spaceObjects.map((s) => s.spaceId),
      })),
      edges: relations.map((r) => ({
        id: r.id,
        from: r.fromObjectId,
        to: r.toObjectId,
        relationType: r.relationType,
        auto: r.auto,
      })),
    };
  }
}
