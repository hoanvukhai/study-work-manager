import { Injectable } from '@nestjs/common';
import { ObjectLifecycle, SpaceRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export interface ObjectAccess {
  /** Là chủ của mục (tạo ra nó) */
  isOwner: boolean;
  canView: boolean;
  /** VR3: chủ mục, hoặc OWNER/EDITOR của một Không gian chung chứa mục */
  canEdit: boolean;
  /** Các Không gian chứa mục mà người dùng có vai trò (VR2: chỉ những nơi này được lộ ra) */
  visibleSpaceIds: string[];
}

export type ObjectAccessResult = ObjectAccess & {
  object: { id: string; userId: string; type: string; title: string; status: string | null };
};

/**
 * C1 — mọi câu hỏi "người này được làm gì với Không gian / mục này?" đi qua đây (spec/06 C1, VR1–VR6).
 * Chỉ phụ thuộc PrismaService nên Object/Space/Collab đều dùng được mà không vòng phụ thuộc.
 */
@Injectable()
export class AccessService {
  constructor(private readonly prisma: PrismaService) {}

  /** Vai trò trong một Không gian: chủ Không gian = OWNER, còn lại tra bảng thành viên; null = không có quyền. */
  async spaceRole(userId: string, spaceId: string): Promise<SpaceRole | null> {
    const space = await this.prisma.space.findUnique({
      where: { id: spaceId },
      select: { userId: true, members: { where: { userId }, select: { role: true } } },
    });
    if (!space) return null;
    if (space.userId === userId) return SpaceRole.OWNER;
    return space.members[0]?.role ?? null;
  }

  /** Vai trò của người dùng trong các Không gian cho trước (chỉ gồm nơi có quyền). */
  async rolesIn(userId: string, spaceIds: string[]): Promise<Map<string, SpaceRole>> {
    const out = new Map<string, SpaceRole>();
    if (spaceIds.length === 0) return out;
    const spaces = await this.prisma.space.findMany({
      where: { id: { in: spaceIds }, OR: [{ userId }, { members: { some: { userId } } }] },
      select: { id: true, userId: true, members: { where: { userId }, select: { role: true } } },
    });
    for (const s of spaces) out.set(s.id, s.userId === userId ? SpaceRole.OWNER : (s.members[0]?.role ?? SpaceRole.VIEWER));
    return out;
  }

  /**
   * Điều kiện lọc chủ mục cho các trang xem theo Không gian (Bảng, Lịch, Ghi chú, Bản đồ): đang xem một Không gian
   * mình có vai trò thì thấy mục của cả nhóm (VR1), ngược lại chỉ thấy mục của mình.
   */
  async ownerFilter(userId: string, spaceId?: string | null): Promise<{ userId?: string }> {
    if (spaceId && (await this.spaceRole(userId, spaceId)) !== null) return {};
    return { userId };
  }

  /** Có `courseId` mà thiếu `spaceId` thì lấy Không gian của môn (để áp VR1 đúng chỗ). */
  async resolveSpace(spaceId?: string | null, courseId?: string | null): Promise<string | undefined> {
    if (spaceId || !courseId) return spaceId ?? undefined;
    const c = await this.prisma.course.findUnique({ where: { id: courseId }, select: { spaceId: true } });
    return c?.spaceId;
  }

  /** VR2: với mục của người khác chỉ giữ các Không gian mình có vai trò. */
  async redactSpaces<T extends { userId: string; spaceObjects: { spaceId?: string; space?: { id: string } }[] }>(viewerId: string, rows: T[]): Promise<T[]> {
    const foreign = rows.filter((o) => o.userId !== viewerId);
    if (foreign.length === 0) return rows;
    const idOf = (x: { spaceId?: string; space?: { id: string } }) => (x.spaceId ?? x.space?.id) as string;
    const roles = await this.rolesIn(viewerId, [...new Set(foreign.flatMap((o) => o.spaceObjects.map(idOf)))]);
    return rows.map((o) => (o.userId === viewerId ? o : { ...o, spaceObjects: o.spaceObjects.filter((x) => roles.has(idOf(x))) }));
  }

  /** Quyền của người dùng với một mục (null = không thấy: trả 404, không lộ sự tồn tại). */
  async objectAccess(userId: string, objectId: string): Promise<ObjectAccessResult | null> {
    const object = await this.prisma.object.findUnique({
      where: { id: objectId },
      select: { id: true, userId: true, type: true, title: true, status: true, lifecycle: true, deletedAt: true, spaceObjects: { select: { spaceId: true } } },
    });
    if (!object) return null;
    const base = { id: object.id, userId: object.userId, type: object.type as string, title: object.title, status: object.status as string | null };
    const spaceIds = object.spaceObjects.map((x) => x.spaceId);
    if (object.userId === userId) return { object: base, isOwner: true, canView: true, canEdit: true, visibleSpaceIds: spaceIds };
    // Người khác chỉ thấy mục đang hoạt động (mục của chủ trong Thùng rác / Lưu trữ thì không)
    if (object.deletedAt || object.lifecycle !== ObjectLifecycle.ACTIVE) return null;
    const roles = await this.rolesIn(userId, spaceIds);
    if (roles.size === 0) return null;
    const canEdit = [...roles.values()].some((r) => r === SpaceRole.OWNER || r === SpaceRole.EDITOR);
    return { object: base, isOwner: false, canView: true, canEdit, visibleSpaceIds: [...roles.keys()] };
  }

  /** Người dùng có phải thành viên (kể cả chủ) của ít nhất một Không gian trong danh sách — dùng kiểm tra người được giao. */
  async isMemberOfAnyOf(userId: string, spaceIds: string[]): Promise<boolean> {
    return (await this.rolesIn(userId, spaceIds)).size > 0;
  }
}
