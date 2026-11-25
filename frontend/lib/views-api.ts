import { apiRequest } from './api';
import { AppObject, ObjectType, TaskStatus } from './objects-api';
import { Space } from './spaces-api';

export interface KanbanResponse {
  todo: AppObject[];
  inProgress: AppObject[];
  done: AppObject[];
  counts: {
    todo: number;
    inProgress: number;
    done: number;
    total: number;
  };
}

export interface RecentItem {
  id: string;
  type: ObjectType;
  title: string;
  status: TaskStatus | null;
  updatedAt: string;
  space: { id: string; name: string; icon: string; color: string | null } | null;
}

export interface DashboardSummaryResponse {
  counts: {
    spacesTotal: number;
    tasksTotal: number;
    todo: number;
    inProgress: number;
    done: number;
    overdue: number;
    notesTotal: number;
    completionRate: number;
  };
  upcomingDeadlines: AppObject[];
  /** Không gian có mục mới sửa nhất trước; `dueSoon`: việc chưa xong có hạn trong 7 ngày (kể cả quá hạn). */
  recentSpaces: (Space & { _count?: { spaceObjects: number }; dueSoon?: number })[];
  /** Mục mới sửa ở mọi Không gian truy cập được (tối đa 6). */
  recentItems: RecentItem[];
  recentTasks: AppObject[];
}

export async function getKanbanView(spaceId?: string): Promise<KanbanResponse> {
  const q = new URLSearchParams();
  if (spaceId) q.set('spaceId', spaceId);
  const qs = q.toString();
  return apiRequest<KanbanResponse>(`/views/kanban${qs ? `?${qs}` : ''}`);
}

export async function getCalendarView(params?: {
  from?: string;
  to?: string;
  spaceId?: string;
  expand?: boolean;
}): Promise<AppObject[]> {
  const query = new URLSearchParams();
  if (params?.from) query.set('from', params.from);
  if (params?.to) query.set('to', params.to);
  if (params?.spaceId) query.set('spaceId', params.spaceId);
  if (params?.expand) query.set('expand', '1');

  const qs = query.toString();
  return apiRequest<AppObject[]>(`/views/calendar${qs ? `?${qs}` : ''}`);
}

export async function getDashboardSummary(): Promise<DashboardSummaryResponse> {
  return apiRequest<DashboardSummaryResponse>('/dashboard/summary');
}

export interface MoveCardPayload {
  objectId: string;
  status: 'TODO' | 'IN_PROGRESS' | 'DONE' | 'CANCELLED';
  /** Cột tự đặt nơi thả (QD-49); có thì trạng thái theo nhóm của cột. */
  columnId?: string;
  /** Thẻ nằm ngay trên chỗ thả. */
  beforeId?: string;
  /** Thẻ nằm ngay dưới chỗ thả. */
  afterId?: string;
}

/** Kéo thả thẻ Kanban: đổi cột + giữ thứ tự. Phản hồi có cùng hình dạng với PATCH /objects/:id. */
export async function moveKanbanCard(payload: MoveCardPayload): Promise<AppObject> {
  return apiRequest<AppObject>('/views/kanban/move', { method: 'PATCH', body: JSON.stringify(payload) });
}
