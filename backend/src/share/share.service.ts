import { Injectable, NotFoundException } from '@nestjs/common';
import { ObjectLifecycle } from '@prisma/client';
import { createHash, randomBytes } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { readNoteSources } from '../common/note-sources';
import { stripLessonSection } from '../common/text';
import { readSteps } from '../object/steps';

const hash = (token: string) => createHash('sha256').update(token).digest('hex');

/**
 * Chế độ «Công khai» của Không gian: chia sẻ CHỈ XEM bằng liên kết bí mật. Chỉ lưu băm token (như đặt lại mật khẩu).
 * Không gian bị lưu trữ hoặc đang ở Thùng rác thì liên kết thôi hoạt động.
 * Trang công khai KHÔNG trả bài học đúc kết, thẻ ôn hay thông tin tài khoản — chỉ tên người chia sẻ và các mục đang hoạt động.
 */
@Injectable()
export class ShareService {
  constructor(private readonly prisma: PrismaService) {}

  private async ownedSpace(userId: string, spaceId: string) {
    const s = await this.prisma.space.findFirst({ where: { id: spaceId, userId }, select: { id: true } });
    if (!s) throw new NotFoundException('Không tìm thấy Không gian');
  }

  /** Tạo (hoặc thay) liên kết: liên kết cũ bị thu hồi. Token chỉ trả MỘT lần. */
  async create(userId: string, spaceId: string) {
    await this.ownedSpace(userId, spaceId);
    const token = randomBytes(32).toString('base64url');
    await this.prisma.$transaction([
      this.prisma.spaceShareLink.updateMany({ where: { spaceId, revokedAt: null }, data: { revokedAt: new Date() } }),
      this.prisma.spaceShareLink.create({ data: { spaceId, tokenHash: hash(token) } }),
    ]);
    const base = (process.env.APP_URL ?? 'http://localhost:3000').replace(/\/$/, '');
    return { token, url: `${base}/shared/${token}` };
  }

  async status(userId: string, spaceId: string) {
    await this.ownedSpace(userId, spaceId);
    const active = await this.prisma.spaceShareLink.count({ where: { spaceId, revokedAt: null } });
    return { shared: active > 0 };
  }

  async revoke(userId: string, spaceId: string) {
    await this.ownedSpace(userId, spaceId);
    const { count } = await this.prisma.spaceShareLink.updateMany({ where: { spaceId, revokedAt: null }, data: { revokedAt: new Date() } });
    return { revoked: count };
  }

  async view(token: string) {
    const link = await this.prisma.spaceShareLink.findFirst({
      where: { tokenHash: hash(token), revokedAt: null },
      include: { space: { include: { user: { select: { fullName: true, lockedAt: true } } } } },
    });
    if (!link || link.space.user.lockedAt || link.space.archivedAt || link.space.deletedAt) throw new NotFoundException('Liên kết không tồn tại hoặc đã bị thu hồi');
    const objects = await this.prisma.object.findMany({
      where: { userId: link.space.userId, lifecycle: ObjectLifecycle.ACTIVE, deletedAt: null, spaceObjects: { some: { spaceId: link.spaceId } } },
      orderBy: { createdAt: 'asc' },
      select: { id: true, type: true, title: true, body: true, steps: true, status: true, priority: true, dueDate: true, startAt: true, endAt: true, url: true, metadata: true },
    });
    // Bài học đúc kết là riêng tư: bỏ mục "Bài học thực hành" khỏi nội dung ghi chú; trích danh sách nguồn an toàn mà không lộ metadata nội bộ
    const safe = objects.map(({ metadata, ...o }) => ({
      ...o,
      sources: o.type === 'NOTE' ? readNoteSources(o.url, metadata) : (o.url ? [o.url] : []),
      body: stripLessonSection(o.body),
      steps: readSteps(o.steps),
    }));
    return {
      space: { name: link.space.name, icon: link.space.icon, color: link.space.color, goal: link.space.goal, dueDate: link.space.dueDate },
      sharedBy: link.space.user.fullName,
      objects: safe,
    };
  }
}
