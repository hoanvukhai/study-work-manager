import { apiRequest } from './api';
import type { Priority, TaskStatus } from './objects-api';

export interface PlanSuggestion {
  id: string;
  title: string;
  status: TaskStatus | null;
  priority: Priority | null;
  dueDate: string | null;
  estimatedMinutes: number | null;
  score: number;
  reasons: string[];
  space?: { id: string; name: string; icon: string } | null;
  /** Việc lặp lại: quá hạn thì «Bỏ qua lần này» thay cho «Dời». */
  recurring?: boolean;
}

export interface PlanOverview {
  suggestions: PlanSuggestion[];
  workload: {
    plannedMinutes: number;
    capacityMinutes: number;
    unestimatedCount: number;
    overloaded: boolean;
  };
}

export function getPlanOverview(): Promise<PlanOverview> {
  return apiRequest<PlanOverview>('/planning/overview');
}

// ---- A8: thêm nhanh bằng câu thường ----
export interface QuickAddParsed {
  title: string;
  dueDate: string | null;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT' | null;
  spaceId: string | null;
  spaceName: string | null;
  estimatedMinutes: number | null;
  /** Luật lặp đọc được từ câu gõ: «hằng tuần», «mỗi thứ 2», «2 tuần một lần»… (24/11). */
  recurrence: { freq: 'DAILY' | 'WEEKLY' | 'MONTHLY'; interval: number } | null;
  recognized: { date?: string; time?: string; priority?: string; space?: string; estimate?: string; repeat?: string };
}

export const quickAddPreview = (text: string) =>
  apiRequest<QuickAddParsed>('/planning/quick-add/preview', { method: 'POST', body: JSON.stringify({ text }) });

export const quickAddCreate = (text: string) =>
  apiRequest<{ id: string; title: string; parsed: QuickAddParsed }>('/planning/quick-add', { method: 'POST', body: JSON.stringify({ text }) });
