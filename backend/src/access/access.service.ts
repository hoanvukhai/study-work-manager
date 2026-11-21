import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

/** Quyền với một Không gian: chỉ chủ (plan/12 «Bỏ phần mời», 22/11). */
export type SpaceAccessRole = 'OWNER';

export interface ObjectAccessResult {
  object: { id: string; userId: string; type: string; title: string; status: string | null };
  /** Các Không gian chứa mục */
  visibleSpaceIds: string[];
}

/**
 * Mọi câu hỏi "người này được làm gì với Không gian / mục này?" đi qua đây. Từ 22/11 mỗi Không gian và mọi mục trong đó
 * chỉ thuộc về một người (không còn mời thành viên); người khác chỉ xem được qua liên kết công khai (module share).
 * Không tìm thấy hoặc không phải của mình đều trả null để không lộ sự tồn tại.
 */
@Injectable()
export class AccessService {
  constructor(private readonly prisma: PrismaService) {}

  /** 'OWNER' nếu Không gian là của người dùng và chưa vào Thùng rác; null nếu không. */
  async spaceRole(userId: string, spaceId: string): Promise<SpaceAccessRole | null> {
    const space = await this.prisma.space.findFirst({ where: { id: spaceId, userId, deletedAt: null }, select: { id: true } });
    return space ? 'OWNER' : null;
  }

  /** Các Không gian (trong danh sách cho trước) là của người dùng. */
  async rolesIn(userId: string, spaceIds: string[]): Promise<Map<string, SpaceAccessRole>> {
    const out = new Map<string, SpaceAccessRole>();
    if (spaceIds.length === 0) return out;
    const spaces = await this.prisma.space.findMany({ where: { id: { in: spaceIds }, userId, deletedAt: null }, select: { id: true } });
    for (const s of spaces) out.set(s.id, 'OWNER');
    return out;
  }

  /** Mục của người dùng (null = không có hoặc không phải của mình: trả 404). */
  async objectAccess(userId: string, objectId: string): Promise<ObjectAccessResult | null> {
    const object = await this.prisma.object.findFirst({
      where: { id: objectId, userId },
      select: { id: true, userId: true, type: true, title: true, status: true, spaceObjects: { select: { spaceId: true } } },
    });
    if (!object) return null;
    const base = { id: object.id, userId: object.userId, type: object.type as string, title: object.title, status: object.status as string | null };
    return { object: base, visibleSpaceIds: object.spaceObjects.map((x) => x.spaceId) };
  }
}
