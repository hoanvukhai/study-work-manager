import { apiRequest } from './api';
import { AppObject } from './objects-api';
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
  recentSpaces: (Space & { _count?: { spaceObjects: number } })[];
  recentTasks: AppObject[];
}

export async function getKanbanView(spaceId?: string, courseId?: string): Promise<KanbanResponse> {
  const q = new URLSearchParams();
  if (spaceId) q.set('spaceId', spaceId);
  if (courseId) q.set('courseId', courseId);
  const qs = q.toString();
  return apiRequest<KanbanResponse>(`/views/kanban${qs ? `?${qs}` : ''}`);
}

export async function getCalendarView(params?: {
  from?: string;
  to?: string;
  spaceId?: string;
  courseId?: string;
  /** CLASS,EXAM (thời khoá biểu) hoặc `plain` (bỏ buổi học và thi). */
  kinds?: string;
}): Promise<AppObject[]> {
  const query = new URLSearchParams();
  if (params?.from) query.set('from', params.from);
  if (params?.to) query.set('to', params.to);
  if (params?.spaceId) query.set('spaceId', params.spaceId);
  if (params?.courseId) query.set('courseId', params.courseId);
  if (params?.kinds) query.set('kinds', params.kinds);

  const qs = query.toString();
  return apiRequest<AppObject[]>(`/views/calendar${qs ? `?${qs}` : ''}`);
}

export async function getDashboardSummary(): Promise<DashboardSummaryResponse> {
  return apiRequest<DashboardSummaryResponse>('/dashboard/summary');
}

export interface MoveCardPayload {
  objectId: string;
  status: 'TODO' | 'IN_PROGRESS' | 'DONE' | 'CANCELLED';
  /** Thẻ nằm ngay trên chỗ thả. */
  beforeId?: string;
  /** Thẻ nằm ngay dưới chỗ thả. */
  afterId?: string;
}

/** Kéo thả thẻ Kanban: đổi cột + giữ thứ tự. Phản hồi có cùng hình dạng với PATCH /objects/:id. */
export async function moveKanbanCard(payload: MoveCardPayload): Promise<AppObject> {
  return apiRequest<AppObject>('/views/kanban/move', { method: 'PATCH', body: JSON.stringify(payload) });
}
