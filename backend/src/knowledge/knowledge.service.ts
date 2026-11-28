import { Injectable } from '@nestjs/common';
import { ObjectLifecycle, ObjectType, Prisma, RelationType, TaskStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { plainExcerpt } from '../common/text';
import { readNoteSources } from '../common/note-sources';
import { diagramExcerpt, isDiagramMeta } from '../library/kind';
import { parseMentions } from './mentions';

/** Số nút tối đa trả về cho bản đồ (giữ giao diện mượt). */
export const MAX_GRAPH_NODES = 400;

/** Các trường một mục cần trên bản đồ. */
const GRAPH_SELECT = {
  id: true,
  userId: true,
  type: true,
  title: true,
  body: true,
  url: true,
  metadata: true,
  status: true,
  dueDate: true,
  startAt: true,
  spaceObjects: { select: { spaceId: true } },
  mapPosition: { select: { x: true, y: true } },
} satisfies Prisma.ObjectSelect;

/** Khối giờ do «Gợi ý xếp lịch» tạo: sự kiện có `metadata.blockFor` là mã việc. */
function isTimeBlock(metadata: Prisma.JsonValue | null): boolean {
  return !!metadata && typeof metadata === 'object' && !Array.isArray(metadata) && !!(metadata as Prisma.JsonObject).blockFor;
}

@Injectable()
export class KnowledgeService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Khi nhập tệp `.md` (vd từ Obsidian): biến các nhắc `[[Tiêu đề]]` thành liên kết thường (RELATES_TO, auto = false)
   * tới ghi chú cùng tiêu đề của chính người dùng. Chỉ thêm, không xoá; không nối với chính mình, mục trong Thùng rác
   * hay mục không phải ghi chú. Từ QD-53, lưu nội dung không còn tự nối: liên kết do người dùng tự đặt.
   */
  async linkMentions(userId: string, objectId: string, body: string | null | undefined) {
    const titles = parseMentions(body);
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

  /**
   * Dữ liệu cho khu Bản đồ (QD-58): các mục đang hoạt động thuộc các loại đã chọn (Bản đồ: ghi chú, việc, sự kiện, bộ thẻ) và
   * liên kết giữa chúng. Không có việc đã huỷ. Sự kiện có đủ như việc (QD-65), trừ
   * khi chưa nối với ghi chú mà là khối giờ do «Gợi ý xếp lịch» tạo, hoặc là một lần đã qua của sự kiện lặp: mỗi chuỗi
   * lặp (lớp học hằng tuần) chỉ còn lần mới nhất, bản đồ không thành hàng chục hình thoi trùng tên.
   */
  async getGraph(userId: string, spaceId?: string, types?: ObjectType[], includeId?: string) {
    const scope: Prisma.ObjectWhereInput = {
      userId,
      lifecycle: ObjectLifecycle.ACTIVE,
      deletedAt: null,
      ...(spaceId && { spaceObjects: { some: { spaceId } } }),
    };
    const withEvents = !types || types.length === 0 || types.includes(ObjectType.EVENT);
    const hidden = withEvents ? await this.hiddenEvents(scope) : [];
    const raw = await this.prisma.object.findMany({
      where: {
        ...scope,
        ...(types && types.length > 0 && { type: { in: types } }),
        ...(hidden.length > 0 && { id: { notIn: hidden } }),
        // `status` có thể rỗng: ghi rõ «rỗng hoặc khác» để không lỡ loại mất ghi chú
        OR: [{ status: null }, { status: { not: TaskStatus.CANCELLED } }],
      },
      orderBy: { updatedAt: 'desc' },
      take: MAX_GRAPH_NODES + 1,
      select: GRAPH_SELECT,
    });
    // Mục đang nối (QD-78): luôn có mặt, kể cả việc đã huỷ, khối giờ, lần cũ của sự kiện lặp.
    const objects = [...raw];
    if (includeId && !objects.some((o) => o.id === includeId)) {
      const extra = await this.prisma.object.findFirst({
        where: {
          ...scope,
          id: includeId,
          type: { in: types && types.length > 0 ? types : [ObjectType.NOTE, ObjectType.TASK, ObjectType.EVENT, ObjectType.DECK] },
        },
        select: GRAPH_SELECT,
      });
      if (extra) objects.unshift(extra);
    }

    const truncated = raw.length > MAX_GRAPH_NODES;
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
      nodes: nodes.map((n) => {
        const kind = n.type === ObjectType.NOTE ? (isDiagramMeta(n.metadata) ? 'diagram' : null) : null;
        const sources = n.type === ObjectType.NOTE && kind !== 'diagram' ? readNoteSources(n.url, n.metadata) : [];
        const excerpt =
          n.type === ObjectType.NOTE
            ? kind === 'diagram'
              ? diagramExcerpt(n.body, 110)
              : plainExcerpt(n.body, 110) || null
            : null;
        return {
          id: n.id,
          type: n.type,
          kind,
          title: n.title,
          excerpt,
          url: sources[0] ?? n.url ?? null,
          sourceCount: sources.length,
          status: n.status,
          // Hạn của việc, giờ bắt đầu của sự kiện: khung bên phải khi bấm một mục (QD-65)
          dueDate: n.dueDate,
          startAt: n.startAt,
          spaceIds: n.spaceObjects.map((s) => s.spaceId),
          // Vị trí đã lưu trên Bản đồ (QD-59); null: chưa có, giao diện tự đặt rồi lưu
          x: n.mapPosition?.x ?? null,
          y: n.mapPosition?.y ?? null,
        };
      }),
      edges: relations.map((r) => ({
        id: r.id,
        from: r.fromObjectId,
        to: r.toObjectId,
        relationType: r.relationType,
        auto: r.auto,
      })),
    };
  }

  /**
   * Mã các sự kiện không lên Bản đồ (QD-65): chưa nối với ghi chú nào và là khối giờ (`metadata.blockFor`) hoặc một lần
   * đã qua của sự kiện lặp (`recurrenceSpawned`: đã sinh lần sau). Lọc ở đây (không lọc theo JSON trong câu truy vấn)
   * cho chắc với mục không có `metadata`.
   */
  private async hiddenEvents(scope: Prisma.ObjectWhereInput): Promise<string[]> {
    const rows = await this.prisma.object.findMany({
      where: {
        ...scope,
        type: ObjectType.EVENT,
        outgoingRel: { none: { toObject: { type: ObjectType.NOTE, lifecycle: ObjectLifecycle.ACTIVE, deletedAt: null } } },
        incomingRel: { none: { fromObject: { type: ObjectType.NOTE, lifecycle: ObjectLifecycle.ACTIVE, deletedAt: null } } },
      },
      select: { id: true, metadata: true, recurrenceSpawned: true },
    });
    return rows.filter((r) => r.recurrenceSpawned || isTimeBlock(r.metadata)).map((r) => r.id);
  }

  /**
   * Lưu vị trí các mục trên Bản đồ (QD-59), ghi đè vị trí cũ. Chỉ lưu mục của chính mình; mục không có (đã xoá, của người
   * khác) thì bỏ qua để một mục vừa bị xoá không làm hỏng cả lần lưu. Một mục gửi nhiều lần thì lấy lần cuối.
   */
  async savePositions(userId: string, positions: { id: string; x: number; y: number }[]) {
    const byId = new Map(positions.map((p) => [p.id, p]));
    if (byId.size === 0) return { saved: 0 };
    const own = await this.prisma.object.findMany({ where: { id: { in: [...byId.keys()] }, userId }, select: { id: true } });
    if (own.length === 0) return { saved: 0 };
    const ids = own.map((o) => o.id);
    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.mapPosition.deleteMany({ where: { objectId: { in: ids } } }),
      this.prisma.mapPosition.createMany({ data: ids.map((id) => ({ objectId: id, x: byId.get(id)!.x, y: byId.get(id)!.y, updatedAt: now })) }),
    ]);
    return { saved: ids.length };
  }
}
