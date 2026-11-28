import { Prisma, TaskStatus } from '@prisma/client';

/**
 * Cột trạng thái tự đặt (QD-49), phần thuần để kiểm thử. Mỗi Không gian có bộ cột riêng; mỗi cột thuộc một
 * trong 4 nhóm cố định. Bảng hiện các cột theo thứ tự nhóm rồi thứ tự trong nhóm; Danh sách vẫn là ô tick
 * (tick là sang cột Xong, bỏ tick là về cột Cần làm).
 * QD-51: chỉ nhóm Đang làm có nhiều cột (thêm, đổi tên, xếp lại, xoá); Cần làm, Xong, Đã huỷ mỗi nhóm đúng một cột, tên cố định.
 */
export const GROUP_ORDER: TaskStatus[] = [TaskStatus.TODO, TaskStatus.IN_PROGRESS, TaskStatus.DONE, TaskStatus.CANCELLED];

export const GROUP_LABEL: Record<TaskStatus, string> = {
  TODO: 'Cần làm',
  IN_PROGRESS: 'Đang làm',
  DONE: 'Xong',
  CANCELLED: 'Đã huỷ',
};

/** Bốn cột của một Không gian mới (tên mặc định thống nhất: Cần làm · Đang làm · Xong · Đã huỷ). */
export const DEFAULT_COLUMNS: { name: string; group: TaskStatus }[] = GROUP_ORDER.map((group) => ({ name: GROUP_LABEL[group], group }));

/** Nhóm có cột tự đặt (QD-51): chỉ Đang làm. Các nhóm khác mỗi nhóm một cột, tên cố định. */
export const ADDABLE_GROUPS: TaskStatus[] = [TaskStatus.IN_PROGRESS];

/** Số cột tối đa của nhóm Đang làm. */
export const MAX_PROGRESS_COLUMNS = 6;
export const MAX_NAME = 40;

export interface ColumnLike {
  id: string;
  name: string;
  group: TaskStatus;
  position: number;
  createdAt?: Date;
}

/** Thứ tự hiển thị: theo nhóm (Cần làm → Đã huỷ), trong nhóm theo `position`, rồi cột tạo trước. */
export function sortColumns<T extends ColumnLike>(cols: T[]): T[] {
  return [...cols].sort(
    (a, b) =>
      GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group) ||
      a.position - b.position ||
      (a.createdAt?.getTime() ?? 0) - (b.createdAt?.getTime() ?? 0),
  );
}

export function firstOfGroup<T extends ColumnLike>(cols: T[], group: TaskStatus): T | undefined {
  return sortColumns(cols).find((c) => c.group === group);
}

/** Cột thật của một việc: cột đã chọn, hoặc (chưa chọn) cột đầu tiên của nhóm trạng thái. */
export function effectiveColumnId(task: { status: TaskStatus | null; columnId: string | null }, cols: ColumnLike[]): string | null {
  if (task.columnId && cols.some((c) => c.id === task.columnId)) return task.columnId;
  return task.status ? (firstOfGroup(cols, task.status)?.id ?? null) : null;
}

export function normalizeName(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}

/** Lỗi của tên cột (trống, quá dài, trùng tên cột khác trong cùng Không gian, không phân biệt hoa thường), hoặc null. */
export function nameError(name: string, cols: ColumnLike[], exceptId?: string): string | null {
  if (!name) return 'Tên cột không được để trống';
  if (name.length > MAX_NAME) return `Tên cột tối đa ${MAX_NAME} ký tự`;
  const lower = name.toLocaleLowerCase('vi');
  const dup = cols.find((c) => c.id !== exceptId && c.name.toLocaleLowerCase('vi') === lower);
  return dup ? `Đã có cột tên «${dup.name}»` : null;
}

/** Lỗi khi thêm cột vào nhóm `group`, hoặc null. */
export function addError(group: TaskStatus, cols: ColumnLike[]): string | null {
  if (!ADDABLE_GROUPS.includes(group)) return 'Chỉ thêm được cột vào nhóm Đang làm';
  if (cols.filter((c) => c.group === group).length >= MAX_PROGRESS_COLUMNS) return `Nhóm Đang làm tối đa ${MAX_PROGRESS_COLUMNS} cột`;
  return null;
}

/** Lỗi khi đổi tên cột, hoặc null: Cần làm, Xong, Đã huỷ giữ tên cố định. */
export function renameError(col: ColumnLike): string | null {
  return ADDABLE_GROUPS.includes(col.group) ? null : 'Chỉ đổi tên được cột trong nhóm Đang làm';
}

/** Lỗi khi xoá cột, hoặc null. Việc trong cột bị xoá tự về cột đầu của cùng nhóm. */
export function deleteError(col: ColumnLike, cols: ColumnLike[]): string | null {
  if (!ADDABLE_GROUPS.includes(col.group)) return 'Chỉ xoá được cột trong nhóm Đang làm';
  if (cols.filter((c) => c.group === col.group).length <= 1) return `Nhóm «${GROUP_LABEL[col.group]}» phải còn ít nhất một cột`;
  return null;
}

/**
 * Xếp lại: `ids` phải đủ và đúng các cột của Không gian. Cột không đổi nhóm; thứ tự trong mỗi nhóm theo `ids`.
 * Trả về vị trí mới của từng cột, hoặc chuỗi lỗi.
 */
export function reorderPositions(cols: ColumnLike[], ids: string[]): Map<string, number> | string {
  const known = new Set(cols.map((c) => c.id));
  if (ids.length !== cols.length || new Set(ids).size !== ids.length || ids.some((id) => !known.has(id))) {
    return 'Danh sách cột không khớp với các cột của Không gian';
  }
  const byId = new Map(cols.map((c) => [c.id, c]));
  const next = new Map<string, number>();
  const counter = new Map<TaskStatus, number>();
  for (const id of ids) {
    const g = byId.get(id)!.group;
    const pos = counter.get(g) ?? 0;
    next.set(id, pos);
    counter.set(g, pos + 1);
  }
  return next;
}

/** Tạo bốn cột mặc định nếu Không gian chưa có cột nào (khi tạo Không gian; đọc cột cũng gọi phòng khi thiếu). */
export async function ensureDefaultColumns(db: Pick<Prisma.TransactionClient, 'taskColumn'>, spaceId: string) {
  const count = await db.taskColumn.count({ where: { spaceId } });
  if (count > 0) return;
  await db.taskColumn.createMany({
    data: DEFAULT_COLUMNS.map((c) => ({ spaceId, name: c.name, group: c.group, position: 0 })),
    skipDuplicates: true,
  });
}
