import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';

/**
 * Đặt ADMIN_REQUIRE_2FA=1 thì trang Quản trị chỉ dùng được khi quản trị viên đã bật xác thực hai lớp (QD-97).
 * Mặc định tắt để không khoá ngoài admin chưa kịp cài; giao diện vẫn nhắc bật.
 */
@Injectable()
export class AdminTwoFactorGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    if (process.env.ADMIN_REQUIRE_2FA !== '1') return true;
    const user = context.switchToHttp().getRequest().user as { twoFactorEnabled?: boolean } | undefined;
    if (user?.twoFactorEnabled) return true;
    throw new ForbiddenException('Quản trị viên cần bật xác thực hai lớp (Cài đặt → Bảo mật) trước khi dùng trang Quản trị');
  }
}
