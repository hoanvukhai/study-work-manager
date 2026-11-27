import { BadRequestException, ForbiddenException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { isRecentLogin } from './recent-login';

/**
 * Xác nhận lại danh tính trước thao tác không lấy lại được (xoá tài khoản, admin xoá người dùng; QD-95, QD-96):
 * có mật khẩu thì nhập đúng mật khẩu của chính mình; tài khoản chỉ có Google thì phải vừa đăng nhập trong 10 phút.
 * Nhờ vậy token bị lộ (đọc trộm localStorage…) không đủ để làm những việc này.
 */
export async function assertReauth(
  user: { passwordHash: string | null },
  input: { password?: string; tokenIssuedAt?: number },
  action: string,
): Promise<void> {
  if (user.passwordHash) {
    if (!input.password) throw new BadRequestException('Vui lòng nhập mật khẩu của bạn để xác nhận');
    if (!(await bcrypt.compare(input.password, user.passwordHash))) throw new BadRequestException('Mật khẩu không đúng');
    return;
  }
  if (!isRecentLogin(input.tokenIssuedAt)) {
    throw new ForbiddenException(`Vì an toàn, hãy đăng xuất rồi đăng nhập lại bằng Google, sau đó ${action} trong vòng 10 phút`);
  }
}
