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
  vsPreviousWeek: { tasksCompleted: number; reviews: number; minutes: number };
}

export interface ActivityDay {
  date: string;
  tasksCompleted: number;
  notesTouched: number;
  reviews: number;
  minutes: number;
  total: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface SpaceActivityReport {
  startDate: string;
  endDate: string;
  today: string;
  weeks: number;
  activeDays: number;
  currentStreak: number;
  longestStreak: number;
  totals: {
    tasksCompleted: number;
    notesTouched: number;
    reviews: number;
    minutes: number;
  };
  taskBreakdown: {
    todo: number;
    inProgress: number;
    done: number;
    overdue: number;
    dueToday: number;
    dueThisWeek: number;
    laterOrUnscheduled: number;
    total: number;
  };
  days: ActivityDay[];
}

export const getWeeklyReport = (offset: number, spaceId?: string) =>
  apiRequest<WeeklyReport>(`/reports/weekly?offset=${offset}${spaceId ? `&spaceId=${spaceId}` : ''}`);

export const getActivityReport = (weeks = 22, spaceId?: string) =>
  apiRequest<SpaceActivityReport>(`/reports/activity?weeks=${weeks}${spaceId ? `&spaceId=${spaceId}` : ''}`);
