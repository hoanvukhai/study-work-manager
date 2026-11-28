import { apiRequest } from './api';
import type { TaskStatus } from './objects-api';

/**
 * Cột trạng thái tự đặt của một Không gian (QD-49). Mỗi cột thuộc một trong 4 nhóm cố định; máy chủ trả các cột
 * theo thứ tự hiển thị (nhóm Cần làm → Đã huỷ, trong nhóm theo thứ tự đã xếp). Việc có `columnId` null nằm ở cột
 * đầu tiên của nhóm trạng thái.
 */
export interface TaskColumn {
  id: string;
  name: string;
  group: TaskStatus;
  position: number;
}

export const GROUP_ORDER: TaskStatus[] = ['TODO', 'IN_PROGRESS', 'DONE', 'CANCELLED'];
export const GROUP_LABEL: Record<TaskStatus, string> = { TODO: 'Cần làm', IN_PROGRESS: 'Đang làm', DONE: 'Xong', CANCELLED: 'Đã huỷ' };
/** Nhóm có cột tự đặt (QD-51): chỉ Đang làm. Cần làm, Xong, Đã huỷ mỗi nhóm một cột, tên cố định. */
export const ADDABLE_GROUPS: TaskStatus[] = ['IN_PROGRESS'];
/** Số cột tối đa của nhóm Đang làm. */
export const MAX_PROGRESS_COLUMNS = 6;

const base = (spaceId: string) => `/spaces/${spaceId}/columns`;

export const listColumns = (spaceId: string) => apiRequest<TaskColumn[]>(base(spaceId));
export const createColumn = (spaceId: string, body: { name: string; group: TaskStatus }) =>
  apiRequest<TaskColumn[]>(base(spaceId), { method: 'POST', body: JSON.stringify(body) });
export const renameColumn = (spaceId: string, id: string, name: string) =>
  apiRequest<TaskColumn[]>(`${base(spaceId)}/${id}`, { method: 'PATCH', body: JSON.stringify({ name }) });
export const reorderColumns = (spaceId: string, ids: string[]) =>
  apiRequest<TaskColumn[]>(`${base(spaceId)}/order`, { method: 'PUT', body: JSON.stringify({ ids }) });
export const deleteColumn = (spaceId: string, id: string) => apiRequest<TaskColumn[]>(`${base(spaceId)}/${id}`, { method: 'DELETE' });

export function firstOfGroup(cols: TaskColumn[], group: TaskStatus): TaskColumn | undefined {
  return cols.find((c) => c.group === group);
}

/** Cột thật của một việc: cột đã chọn, hoặc cột đầu tiên của nhóm trạng thái. */
export function columnOf(task: { status: TaskStatus | null; columnId?: string | null }, cols: TaskColumn[]): TaskColumn | undefined {
  const own = task.columnId ? cols.find((c) => c.id === task.columnId) : undefined;
  return own ?? (task.status ? firstOfGroup(cols, task.status) : undefined);
}
