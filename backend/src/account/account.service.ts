import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

/** 2: thêm thông tin tệp đính kèm (không kèm nội dung tệp), bình luận, Không gian đã tham gia (plan/11 L6). */
export const EXPORT_FORMAT_VERSION = 2;

/** Xuất TOÀN BỘ dữ liệu của chính người dùng (quyền sở hữu và mang dữ liệu đi). Không bao giờ chứa mật khẩu hay token. */
@Injectable()
export class AccountService {
  constructor(private readonly prisma: PrismaService) {}

  async exportData(userId: string) {
    const [user, spaces, objects, spaceObjects, relations, flashcards, reviews, sessions, notifications, settings, reflections, attachments, comments, memberships] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        select: { email: true, fullName: true, avatarUrl: true, createdAt: true },
      }),
      this.prisma.space.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } }),
      this.prisma.object.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } }),
      this.prisma.spaceObject.findMany({ where: { space: { userId } } }),
      this.prisma.objectRelation.findMany({ where: { fromObject: { userId } } }),
      this.prisma.flashcard.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } }),
      this.prisma.flashcardReview.findMany({ where: { userId }, orderBy: { reviewedAt: 'asc' } }),
      this.prisma.studySession.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } }),
      this.prisma.notification.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } }),
      this.prisma.notificationSettings.findUnique({ where: { userId } }),
      this.prisma.reflection.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } }),
      // Chỉ thông tin tệp, không xuất khoá lưu trữ, mã băm hay nội dung tệp
      this.prisma.attachment.findMany({
        where: { userId },
        orderBy: { createdAt: 'asc' },
        select: { id: true, objectId: true, fileName: true, mime: true, sizeBytes: true, createdAt: true },
      }),
      this.prisma.comment.findMany({
        where: { userId },
        orderBy: { createdAt: 'asc' },
        select: { id: true, objectId: true, content: true, createdAt: true, editedAt: true, deletedAt: true },
      }),
      this.prisma.spaceMember.findMany({
        where: { userId },
        orderBy: { joinedAt: 'asc' },
        select: { spaceId: true, role: true, joinedAt: true, space: { select: { name: true } } },
      }),
    ]);

    return {
      format: 'study-work-manager-export',
      version: EXPORT_FORMAT_VERSION,
      exportedAt: new Date().toISOString(),
      user,
      counts: {
        spaces: spaces.length,
        objects: objects.length,
        relations: relations.length,
        flashcards: flashcards.length,
        reflections: reflections.length,
        attachments: attachments.length,
        comments: comments.length,
        memberships: memberships.length,
      },
      spaces,
      objects,
      placements: spaceObjects,
      relations,
      flashcards,
      reflections,
      flashcardReviews: reviews,
      studySessions: sessions,
      notifications,
      notificationSettings: settings,
      attachments,
      comments,
      memberships: memberships.map((m) => ({ spaceId: m.spaceId, spaceName: m.space.name, role: m.role, joinedAt: m.joinedAt })),
    };
  }
}
