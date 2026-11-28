const COMMON = new Set([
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

export function passwordStrength(password: string, email?: string): { score: 0 | 1 | 2 | 3; label: 'Yếu' | 'Khá' | 'Mạnh' } {
  if (!password) return { score: 0, label: 'Yếu' };
  const hasLetter = /[A-Za-z]/.test(password);
  const hasDigit = /\d/.test(password);
  const local = email?.split('@')[0]?.trim().toLowerCase() ?? '';
  const hasEmail = local.length >= 4 && password.toLowerCase().includes(local);
  if (password.length < 8 || !hasLetter || !hasDigit || COMMON.has(password.toLowerCase()) || hasEmail) {
    return { score: 1, label: 'Yếu' };
  }
  const mixedCase = /[a-z]/.test(password) && /[A-Z]/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);
  if ((password.length >= 12 && mixedCase) || (password.length >= 10 && hasSymbol)) {
    return { score: 3, label: 'Mạnh' };
  }
  return { score: 2, label: 'Khá' };
}
