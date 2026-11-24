import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

/**
 * 2: thêm thông tin tệp đính kèm (không kèm nội dung tệp), bình luận, Không gian đã tham gia (plan/11 L6).
 * 3: bỏ bình luận và Không gian đã tham gia vì không còn làm nhóm kiểu mời (22/11).
 * 4: bỏ thông tin tệp đính kèm vì app không còn nhận tải tệp lên (QD-45, 22/11).
 * 5: thêm cột trạng thái tự đặt của các Không gian (`taskColumns`); mục có `columnId` (QD-49, 22/11).
 * 6: bỏ mô tả (QD-76, 24/11): mục có `body` (nội dung ghi chú) và `steps` (các bước của việc); Không gian không còn `description`.
 */
export const EXPORT_FORMAT_VERSION = 6;

/** Xuất TOÀN BỘ dữ liệu của chính người dùng (quyền sở hữu và mang dữ liệu đi). Không bao giờ chứa mật khẩu hay token. */
@Injectable()
export class AccountService {
  constructor(private readonly prisma: PrismaService) {}

  async exportData(userId: string) {
    const [user, spaces, objects, spaceObjects, relations, flashcards, reviews, sessions, notifications, settings, reflections, taskColumns] = await Promise.all([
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
      this.prisma.taskColumn.findMany({ where: { space: { userId } }, orderBy: [{ spaceId: 'asc' }, { group: 'asc' }, { position: 'asc' }] }),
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
      },
      spaces,
      taskColumns,
      objects,
      placements: spaceObjects,
      relations,
      flashcards,
      reflections,
      flashcardReviews: reviews,
      studySessions: sessions,
      notifications,
      notificationSettings: settings,
    };
  }
}
