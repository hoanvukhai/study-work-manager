import { BadRequestException, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';

/**
 * 2: thêm thông tin tệp đính kèm (không kèm nội dung tệp), bình luận, Không gian đã tham gia (plan/11 L6).
 * 3: bỏ bình luận và Không gian đã tham gia vì không còn làm nhóm kiểu mời (22/11).
 * 4: bỏ thông tin tệp đính kèm vì app không còn nhận tải tệp lên (QD-45, 22/11).
 * 5: thêm cột trạng thái tự đặt của các Không gian (`taskColumns`); mục có `columnId` (QD-49, 22/11).
 * 6: bỏ mô tả (QD-76, 24/11): mục có `body` (nội dung ghi chú) và `steps` (các bước của việc); Không gian không còn `description`.
 * 7: bỏ bảng `reflections` và các giá trị cũ đã dọn ở KT-1 (QD-84, 25/11).
 */
export const EXPORT_FORMAT_VERSION = 7;

/** Tài khoản không mật khẩu (chỉ Google) chỉ xoá được trong ngần này giây sau khi đăng nhập (QD-95). */
export const RECENT_LOGIN_SECONDS = 10 * 60;

/** Xuất TOÀN BỘ dữ liệu của chính người dùng (quyền sở hữu và mang dữ liệu đi). Không bao giờ chứa mật khẩu hay token. */
@Injectable()
export class AccountService {
  constructor(private readonly prisma: PrismaService) {}

  async exportData(userId: string) {
    const [user, spaces, objects, spaceObjects, relations, flashcards, reviews, sessions, notifications, settings, taskColumns] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        select: { email: true, fullName: true, avatarUrl: true, createdAt: true, emailVerifiedAt: true },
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
      },
      spaces,
      taskColumns,
      objects,
      placements: spaceObjects,
      relations,
      flashcards,
      flashcardReviews: reviews,
      studySessions: sessions,
      notifications,
      notificationSettings: settings,
    };
  }

  /**
   * Xoá vĩnh viễn tài khoản và toàn bộ dữ liệu của người dùng (QD-33, CD-3).
   * Có mật khẩu: nhập đúng mật khẩu. Chỉ đăng nhập bằng Google (QD-95): gõ đúng email VÀ vừa đăng nhập trong 10 phút,
   * để token bị lộ từ lâu không xoá được tài khoản.
   */
  async deleteAccount(userId: string, dto: { password?: string; confirmEmail?: string }, tokenIssuedAt?: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, passwordHash: true, role: true },
    });
    if (!user) throw new UnauthorizedException('Không tìm thấy tài khoản');
    if (user.role === Role.ADMIN) {
      throw new BadRequestException('Tài khoản quản trị không tự xoá được');
    }
    if (user.passwordHash) {
      if (!dto.password) throw new BadRequestException('Vui lòng nhập mật khẩu');
      const ok = await bcrypt.compare(dto.password, user.passwordHash);
      if (!ok) {
        throw new BadRequestException('Mật khẩu không đúng');
      }
    } else {
      if ((dto.confirmEmail ?? '').trim().toLowerCase() !== user.email) {
        throw new BadRequestException('Hãy gõ đúng địa chỉ email của tài khoản để xác nhận');
      }
      if (!tokenIssuedAt || Date.now() / 1000 - tokenIssuedAt > RECENT_LOGIN_SECONDS) {
        throw new ForbiddenException('Vì an toàn, hãy đăng xuất rồi đăng nhập lại bằng Google, sau đó xoá tài khoản trong vòng 10 phút');
      }
    }
    await this.prisma.user.delete({ where: { id: userId } });
    return { message: 'Đã xoá tài khoản và toàn bộ dữ liệu' };
  }
}
