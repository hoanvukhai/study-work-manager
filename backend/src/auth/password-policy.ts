export const COMMON_PASSWORDS = new Set([
  '12345678',
  '123456789',
  '1234567890',
  'password',
  'password1',
  'password123',
  'passw0rd',
  'qwerty123',
  'qwertyuiop',
  '11111111',
  '00000000',
  '88888888',
  '66666666',
  '12341234',
  '123123123',
  'abc12345',
  'abcd1234',
  'a1234567',
  'admin123',
  'admin1234',
  'iloveyou',
  'iloveyou1',
  'welcome1',
  'letmein1',
  '1q2w3e4r',
  '1qaz2wsx',
  'zaq12wsx',
  'matkhau',
  'matkhau1',
  'matkhau123',
  'anhyeuem',
  'anhyeuem1',
  'yeuem123',
  'vietnam1',
  'vietnam123',
]);

/** Kiểm tra độ an toàn cơ bản của mật khẩu; trả về thông báo lỗi tiếng Việt hoặc null nếu đạt (CD-2, QD-89). */
export function passwordProblem(password: string, email?: string): string | null {
  if (password.length < 8) return 'Mật khẩu phải có ít nhất 8 ký tự';
  if (Buffer.byteLength(password, 'utf8') > 72) return 'Mật khẩu quá dài (tối đa 72 byte)';
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return 'Mật khẩu cần có cả chữ và số';
  if (COMMON_PASSWORDS.has(password.toLowerCase())) return 'Mật khẩu này quá phổ biến, hãy chọn mật khẩu khác';
  const local = email?.split('@')[0]?.trim().toLowerCase() ?? '';
  if (local.length >= 4 && password.toLowerCase().includes(local)) return 'Mật khẩu không nên chứa email';
  return null;
}
