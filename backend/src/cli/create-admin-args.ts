/** Tham số dòng lệnh của create-admin (tách riêng để test không cần bcrypt, Prisma). */
export interface CreateAdminArgs {
  email: string;
  name: string;
  promote: boolean;
}

const USAGE = 'Cách dùng: create-admin <email> [--name "Họ tên"] [--promote]';

/** Đọc tham số dòng lệnh; trả chuỗi lỗi nếu sai. */
export function parseCreateAdminArgs(argv: string[]): CreateAdminArgs | string {
  let email = '';
  let name = 'Quản trị viên';
  let promote = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--promote') promote = true;
    else if (a === '--name') {
      const v = argv[++i]?.trim();
      if (!v) return `Thiếu họ tên sau --name. ${USAGE}`;
      if (v.length > 100) return 'Họ tên tối đa 100 ký tự';
      name = v;
    } else if (a.startsWith('--')) return `Không hiểu tham số ${a}. ${USAGE}`;
    else if (!email) email = a.trim().toLowerCase();
    else return `Thừa tham số ${a}. ${USAGE}`;
  }
  if (!email) return USAGE;
  if (email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return `Email không hợp lệ: ${email}`;
  return { email, name, promote };
}
