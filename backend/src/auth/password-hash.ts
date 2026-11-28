import * as bcrypt from 'bcrypt';

/** Số vòng băm bcrypt cho mật khẩu mới (dùng chung cho đăng ký, đổi mật khẩu, tạo admin). */
export const BCRYPT_ROUNDS = 10;

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}
