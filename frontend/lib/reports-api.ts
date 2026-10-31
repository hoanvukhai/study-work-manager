import { apiRequest } from './api';

export interface WeeklyReport {
  weekStart: string;
  weekEnd: string;
  isCurrentWeek: boolean;
  tasks: {
    completed: number;
    created: number;
    dueInWeek: number;
    dueAndDone: number;
    dueNotDone: number;
    onTimeRate: number | null;
  };
  study: {
    reviews: number;
    retentionRate: number | null;
    minutes: number;
    activeDays: number;
  };
  days: { date: string; tasksCompleted: number; reviews: number; minutes: number }[];
  topSpaces: { id: string; name: string; icon: string; completed: number }[];
  vsPreviousWeek: { tasksCompleted: number; reviews: number; minutes: number; lessonsWritten?: number };
  /** Chỉ số vòng Tri–Hành (đo theo hướng tích cực). */
  loop?: {
    doneEligible: number;
    reflected: number;
    skipped: number;
    pending: number;
    reflectionRate: number | null;
    lessonsWritten: number;
    notesEnriched: number;
    spawnedCreated: number;
    spawnedDone: number;
    topNotes: { id: string; title: string; lessons: number }[];
  };
}

export const getWeeklyReport = (offset: number) => apiRequest<WeeklyReport>(`/reports/weekly?offset=${offset}`);
