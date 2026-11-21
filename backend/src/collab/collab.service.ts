import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { SpaceRole } from '@prisma/client';
import { createHash, randomBytes } from 'crypto';
import { APP_NAME } from '../common/brand';
import { MailService } from '../mail/mail.service';
import { NOTIFICATION_TYPES, NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { AccessService } from './access.service';
import { ActivityService } from './activity.service';

const INVITE_TTL_MS = 7 * 24 * 3600 * 1000;
const hash = (token: string) => createHash('sha256').update(token).digest('hex');
const appUrl = () => (process.env.APP_URL ?? 'http://localhost:3000').replace(/\/$/, '');

/**
 * C1 — thành viên, lời mời, bình luận, nhật ký hoạt động của Không gian chung (spec/06 C1).
 * Không gian riêng không bị ảnh hưởng: chưa mời ai thì không có dòng nào ở các bảng này.
 */
@Injectable()
export class CollabService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
    private readonly activity: ActivityService,
    private readonly notifications: NotificationsService,
    private readonly mail: MailService,
  ) {}

  // ---------- Quyền ----------

  private async requireRole(userId: string, spaceId: string): Promise<SpaceRole> {
    const role = await this.access.spaceRole(userId, spaceId);
    if (!role) throw new NotFoundException('Không tìm thấy Không gian yêu cầu');
    return role;
  }

  private async requireOwner(userId: string, spaceId: string) {
    const role = await this.requireRole(userId, spaceId);
    if (role !== SpaceRole.OWNER) throw new ForbiddenException('Chỉ chủ Không gian mới làm được việc này');
  }

  // ---------- Thành viên ----------

  async members(userId: string, spaceId: string) {
    const role = await this.requireRole(userId, spaceId);
    const space = await this.prisma.space.findUniqueOrThrow({
      where: { id: spaceId },
      select: { user: { select: { id: true, fullName: true, email: true } }, members: { include: { user: { select: { id: true, fullName: true, email: true } } }, orderBy: { joinedAt: 'asc' } } },
    });
    // Email chỉ hiện cho chủ Không gian (người khác chỉ thấy tên)
    const email = (e: string) => (role === SpaceRole.OWNER ? e : null);
    return {
      myRole: role,
      members: [
        { userId: space.user.id, fullName: space.user.fullName, email: email(space.user.email), role: SpaceRole.OWNER as SpaceRole, joinedAt: null as Date | null },
        ...space.members.map((m) => ({ userId: m.userId, fullName: m.user.fullName, email: email(m.user.email), role: m.role, joinedAt: m.joinedAt as Date | null })),
      ],
    };
  }

  async setRole(userId: string, spaceId: string, targetId: string, role: 'EDITOR' | 'VIEWER') {
    await this.requireOwner(userId, spaceId);
    const { count } = await this.prisma.spaceMember.updateMany({ where: { spaceId, userId: targetId }, data: { role } });
    if (count === 0) throw new NotFoundException('Không tìm thấy thành viên');
    await this.activity.logForSpace(userId, spaceId, 'ROLE_CHANGED', { targetId, role });
    return { userId: targetId, role };
  }

  /** Chủ mời ra, hoặc thành viên tự rời nhóm. Mất quyền ngay; việc đang giao cho người đó được bỏ giao. */
  async removeMember(userId: string, spaceId: string, targetId: string) {
    const role = await this.requireRole(userId, spaceId);
    const leaving = targetId === userId;
    if (!leaving && role !== SpaceRole.OWNER) throw new ForbiddenException('Chỉ chủ Không gian mới mời thành viên ra được');
    if (leaving && role === SpaceRole.OWNER) throw new BadRequestException('Chủ Không gian không thể rời; hãy xoá chia sẻ hoặc xoá Không gian');
    await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.spaceMember.deleteMany({ where: { spaceId, userId: targetId } });
      if (count === 0) throw new NotFoundException('Không tìm thấy thành viên');
      await tx.object.updateMany({ where: { assigneeId: targetId, spaceObjects: { some: { spaceId } } }, data: { assigneeId: null } });
      const left = await tx.spaceMember.count({ where: { spaceId } });
      if (left === 0) await tx.space.update({ where: { id: spaceId }, data: { isShared: false } });
    });
    await this.activity.logForSpace(userId, spaceId, leaving ? 'MEMBER_LEFT' : 'MEMBER_REMOVED', { targetId });
    return { removed: true };
  }

  // ---------- Lời mời ----------

  async invite(userId: string, spaceId: string, email: string, role: 'EDITOR' | 'VIEWER') {
    await this.requireOwner(userId, spaceId);
    const space = await this.prisma.space.findUniqueOrThrow({ where: { id: spaceId }, select: { name: true, user: { select: { id: true, email: true, fullName: true } } } });
    if (space.user.email.toLowerCase() === email) throw new ConflictException('Đây là chủ của Không gian');
    const target = await this.prisma.user.findFirst({ where: { email: { equals: email, mode: 'insensitive' }, lockedAt: null }, select: { id: true } });
    if (target) {
      const already = await this.prisma.spaceMember.count({ where: { spaceId, userId: target.id } });
      if (already) throw new ConflictException('Người này đã là thành viên');
    }
    const token = randomBytes(32).toString('base64url');
    // Mỗi email một lời mời đang chờ: lời mời cũ bị thay
    await this.prisma.$transaction([
      this.prisma.spaceInvite.deleteMany({ where: { spaceId, acceptedAt: null, email: { equals: email, mode: 'insensitive' } } }),
      this.prisma.spaceInvite.create({
        data: { spaceId, email, role, tokenHash: hash(token), invitedBy: userId, expiresAt: new Date(Date.now() + INVITE_TTL_MS) },
      }),
    ]);
    const url = `${appUrl()}/invites/${token}`;
    await this.mail
      .send({ to: email, subject: `${space.user.fullName} mời bạn vào Không gian «${space.name}»`, text: `${space.user.fullName} mời bạn tham gia Không gian «${space.name}» trên ${APP_NAME}.\n\nMở liên kết này (đăng nhập bằng email ${email}), hiệu lực 7 ngày:\n${url}\n` })
      .catch(() => undefined);
    if (target) {
      await this.notifications.createOnce({
        userId: target.id,
        type: NOTIFICATION_TYPES.INVITED,
        title: 'Lời mời vào Không gian chung',
        message: `${space.user.fullName} mời bạn vào «${space.name}». Lời mời nằm ở Trang chủ, bấm «Chấp nhận» để vào.`,
        dedupeKey: `INVITED:${spaceId}:${Date.now()}`,
        data: { spaceId },
      });
    }
    return { email, role, url, expiresInDays: 7 };
  }

  async listInvites(userId: string, spaceId: string) {
    await this.requireOwner(userId, spaceId);
    const rows = await this.prisma.spaceInvite.findMany({ where: { spaceId, acceptedAt: null, expiresAt: { gt: new Date() } }, orderBy: { createdAt: 'desc' } });
    return rows.map((i) => ({ id: i.id, email: i.email, role: i.role, expiresAt: i.expiresAt, createdAt: i.createdAt }));
  }

  async revokeInvite(userId: string, spaceId: string, inviteId: string) {
    await this.requireOwner(userId, spaceId);
    const { count } = await this.prisma.spaceInvite.deleteMany({ where: { id: inviteId, spaceId, acceptedAt: null } });
    if (count === 0) throw new NotFoundException('Không tìm thấy lời mời');
    return { revoked: true };
  }

  /** Lời mời đang chờ gửi tới email của chính người dùng. */
  async myInvites(userId: string) {
    const me = await this.prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { email: true } });
    const rows = await this.prisma.spaceInvite.findMany({
      where: { email: { equals: me.email, mode: 'insensitive' }, acceptedAt: null, expiresAt: { gt: new Date() } },
      include: { space: { select: { name: true, icon: true } }, inviter: { select: { fullName: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((i) => ({ id: i.id, role: i.role, spaceName: i.space.name, spaceIcon: i.space.icon, invitedBy: i.inviter.fullName, expiresAt: i.expiresAt }));
  }

  async accept(userId: string, dto: { token?: string; inviteId?: string }) {
    const me = await this.prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { email: true, fullName: true } });
    const invite = await this.prisma.spaceInvite.findFirst({
      where: { acceptedAt: null, expiresAt: { gt: new Date() }, ...(dto.token ? { tokenHash: hash(dto.token) } : { id: dto.inviteId }) },
      include: { space: { select: { id: true, name: true, userId: true } } },
    });
    if (!invite) throw new NotFoundException('Lời mời không tồn tại hoặc đã hết hạn');
    // Lời mời chỉ dành cho đúng email được mời (liên kết bị chuyển tiếp cũng không dùng được)
    if (invite.email.toLowerCase() !== me.email.toLowerCase()) throw new ForbiddenException(`Lời mời này dành cho ${invite.email}. Hãy đăng nhập bằng email đó.`);
    if (invite.space.userId === userId) throw new ConflictException('Bạn là chủ của Không gian này');
    await this.prisma.$transaction([
      this.prisma.spaceMember.upsert({
        where: { spaceId_userId: { spaceId: invite.spaceId, userId } },
        create: { spaceId: invite.spaceId, userId, role: invite.role },
        update: { role: invite.role },
      }),
      this.prisma.spaceInvite.update({ where: { id: invite.id }, data: { acceptedAt: new Date() } }),
      this.prisma.space.update({ where: { id: invite.spaceId }, data: { isShared: true } }),
    ]);
    await this.activity.logForSpace(userId, invite.spaceId, 'MEMBER_JOINED', { role: invite.role });
    await this.notifications.createOnce({
      userId: invite.space.userId,
      type: NOTIFICATION_TYPES.INVITED,
      title: 'Có người vừa tham gia',
      message: `${me.fullName} đã tham gia «${invite.space.name}».`,
      dedupeKey: `JOINED:${invite.id}`,
      data: { spaceId: invite.spaceId },
    });
    return { spaceId: invite.spaceId, role: invite.role };
  }

  // ---------- Bình luận ----------

  private async viewable(userId: string, objectId: string) {
    const acc = await this.access.objectAccess(userId, objectId);
    if (!acc) throw new NotFoundException('Không tìm thấy mục được yêu cầu');
    return acc;
  }

  async listComments(userId: string, objectId: string) {
    await this.viewable(userId, objectId);
    const rows = await this.prisma.comment.findMany({
      where: { objectId, deletedAt: null },
      orderBy: { createdAt: 'asc' },
      take: 500,
      include: { user: { select: { id: true, fullName: true } } },
    });
    return rows.map((c) => ({ id: c.id, content: c.content, createdAt: c.createdAt, editedAt: c.editedAt, author: c.user, mine: c.userId === userId }));
  }

  async addComment(userId: string, objectId: string, content: string) {
    const acc = await this.viewable(userId, objectId);
    // Bình luận chỉ dành cho mục nằm trong Không gian chung (mục riêng không có người đọc)
    const shared = await this.prisma.spaceObject.count({ where: { objectId, space: { isShared: true } } });
    if (shared === 0) throw new BadRequestException('Chỉ bình luận được ở mục thuộc Không gian chung');
    const me = await this.prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { fullName: true } });
    const c = await this.prisma.comment.create({ data: { objectId, userId, content } });
    await this.activity.logForObject(userId, objectId, 'COMMENTED', { title: acc.object.title });

    // Báo cho chủ mục, người được giao và người được nhắc @Tên
    const obj = await this.prisma.object.findUniqueOrThrow({ where: { id: objectId }, select: { userId: true, assigneeId: true, spaceObjects: { select: { spaceId: true } } } });
    const spaceIds = obj.spaceObjects.map((s) => s.spaceId);
    const people = await this.prisma.user.findMany({
      where: { lockedAt: null, OR: [{ spaceMemberships: { some: { spaceId: { in: spaceIds } } } }, { spaces: { some: { id: { in: spaceIds } } } }] },
      select: { id: true, fullName: true },
    });
    const lower = content.toLowerCase();
    const mentioned = new Set(people.filter((p) => p.id !== userId && lower.includes(`@${p.fullName.toLowerCase()}`)).map((p) => p.id));
    const interested = new Set([obj.userId, obj.assigneeId].filter((x): x is string => !!x && x !== userId));
    const snippet = content.length > 120 ? `${content.slice(0, 117)}…` : content;
    for (const id of mentioned) {
      await this.notifications.createOnce({ userId: id, objectId, type: NOTIFICATION_TYPES.MENTIONED, title: `${me.fullName} nhắc đến bạn`, message: `«${acc.object.title}»: ${snippet}`, dedupeKey: `MENTIONED:${c.id}:${id}` });
    }
    for (const id of interested) {
      if (mentioned.has(id)) continue;
      await this.notifications.createOnce({ userId: id, objectId, type: NOTIFICATION_TYPES.COMMENTED, title: `${me.fullName} bình luận`, message: `«${acc.object.title}»: ${snippet}`, dedupeKey: `COMMENTED:${c.id}:${id}` });
    }
    return { id: c.id, content: c.content, createdAt: c.createdAt, editedAt: null, author: { id: userId, fullName: me.fullName }, mine: true };
  }

  private async ownComment(userId: string, commentId: string) {
    const c = await this.prisma.comment.findFirst({ where: { id: commentId, deletedAt: null } });
    if (!c) throw new NotFoundException('Không tìm thấy bình luận');
    await this.viewable(userId, c.objectId);
    if (c.userId !== userId) throw new ForbiddenException('Chỉ tác giả mới sửa hoặc xoá được bình luận');
    return c;
  }

  async editComment(userId: string, commentId: string, content: string) {
    await this.ownComment(userId, commentId);
    const c = await this.prisma.comment.update({ where: { id: commentId }, data: { content, editedAt: new Date() } });
    return { id: c.id, content: c.content, editedAt: c.editedAt };
  }

  async deleteComment(userId: string, commentId: string) {
    await this.ownComment(userId, commentId);
    await this.prisma.comment.update({ where: { id: commentId }, data: { deletedAt: new Date() } });
    return { deleted: true };
  }

  // ---------- Nhật ký hoạt động ----------

  async activityFeed(userId: string, spaceId: string, limit = 50, before?: string) {
    await this.requireRole(userId, spaceId);
    const beforeDate = before ? new Date(before) : null;
    if (beforeDate && Number.isNaN(beforeDate.getTime())) throw new BadRequestException('Mốc thời gian không hợp lệ');
    const rows = await this.prisma.activity.findMany({
      where: { spaceId, ...(beforeDate && { createdAt: { lt: beforeDate } }) },
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: { actor: { select: { id: true, fullName: true } }, object: { select: { id: true, title: true } } },
    });
    return rows.map((a) => ({ id: a.id, action: a.action, data: a.data, createdAt: a.createdAt, actor: a.actor, object: a.object }));
  }
}
