/** Tham số dòng lệnh của seed-demo (tách riêng để test không cần Prisma, bcrypt). */
export interface SeedDemoArgs {
  /** Xoá hết tài khoản mẫu (và dữ liệu của chúng) rồi dừng. */
  remove: boolean;
}

const USAGE = 'Cách dùng: seed-demo [--xoa]';

/** Đọc tham số; trả chuỗi lỗi nếu sai. */
export function parseSeedDemoArgs(argv: string[]): SeedDemoArgs | string {
  let remove = false;
  for (const a of argv) {
    if (a === '--xoa') remove = true;
    else return `Không hiểu tham số ${a}. ${USAGE}`;
  }
  return { remove };
}
