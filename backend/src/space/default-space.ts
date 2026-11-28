import { Prisma } from '@prisma/client';
import { ensureDefaultColumns } from '../column/columns';

/** Tên «Không gian trắng» tạo khi đăng ký (plan/14 §3.10); người dùng đổi tên tuỳ ý. */
export const DEFAULT_SPACE_NAME = 'Không gian của tôi';

/**
 * Không gian mặc định = Không gian của mình cũ nhất còn dùng (chưa lưu trữ, chưa vào Thùng rác);
 * chưa có thì tạo «Không gian của tôi». Mọi mục tạo mà không nêu Không gian đều vào đây.
 */
export async function ensureDefaultSpace(db: Pick<Prisma.TransactionClient, 'space' | 'taskColumn'>, userId: string) {
  const existing = await db.space.findFirst({
    where: { userId, archivedAt: null, deletedAt: null },
    orderBy: { createdAt: 'asc' },
  });
  if (existing) return existing;
  const space = await db.space.create({ data: { userId, name: DEFAULT_SPACE_NAME, icon: '📁', settings: {} } });
  await ensureDefaultColumns(db, space.id); // cột trạng thái mặc định (QD-49)
  return space;
}
