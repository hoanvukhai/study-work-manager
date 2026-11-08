import { apiRequest } from './api';

export type NeededStatus = 'NO_TARGET' | 'REACHED' | 'POSSIBLE' | 'IMPOSSIBLE';

export interface GradeSummary {
  value: number | null;
  complete: boolean;
  weightDone: number;
  weightAll: number;
}
export interface GradeNeeded {
  status: NeededStatus;
  needed?: number;
}

export interface Course {
  id: string;
  spaceId: string;
  name: string;
  code: string | null;
  teacher: string | null;
  credits: number | null;
  semester: string | null;
  targetGrade: number | null;
  archivedAt: string | null;
  createdAt: string;
}

export interface CourseListItem extends Course {
  spaceName: string;
  tasks: { done: number; total: number };
  dueCards: number;
  nextClassAt: string | null;
  grade: GradeSummary;
  needed: GradeNeeded;
}

export interface GradeItem {
  id: string;
  courseId: string;
  name: string;
  weight: number;
  score: number | null;
  maxScore: number;
  objectId: string | null;
}

export interface CourseDetail extends Course {
  gradeItems: GradeItem[];
  grade: GradeSummary;
  needed: GradeNeeded;
}

export interface SemesterSummary {
  semester: string | null;
  credits: number;
  average: number | null;
  courses: number;
}

export interface CoursePayload {
  name?: string;
  code?: string | null;
  teacher?: string | null;
  credits?: number | null;
  semester?: string | null;
  targetGrade?: number | null;
  isArchived?: boolean;
}

export interface GradePayload {
  name?: string;
  weight?: number;
  score?: number | null;
  maxScore?: number;
  objectId?: string | null;
}

export interface TimetableSeries {
  seriesId: string;
  title: string;
  weekdays: number[];
  startTime: string;
  endTime: string;
  location: string | null;
  total: number;
  upcoming: number;
  first: string;
  last: string;
}

export interface TimetablePayload {
  weekdays: number[];
  startTime: string;
  endTime: string;
  fromDate: string;
  toDate: string;
  title?: string;
  location?: string;
}

export const getCourses = (p: { spaceId?: string; includeArchived?: boolean } = {}) => {
  const q = new URLSearchParams();
  if (p.spaceId) q.set('spaceId', p.spaceId);
  if (p.includeArchived) q.set('includeArchived', 'true');
  return apiRequest<CourseListItem[]>(`/courses${q.toString() ? `?${q}` : ''}`);
};
export const getCourseSummary = (spaceId?: string) => apiRequest<SemesterSummary[]>(`/courses/summary${spaceId ? `?spaceId=${spaceId}` : ''}`);
export const getCourse = (id: string) => apiRequest<CourseDetail>(`/courses/${id}`);
export const createCourse = (payload: CoursePayload & { spaceId: string; name: string }) =>
  apiRequest<Course>('/courses', { method: 'POST', body: JSON.stringify(payload) });
export const updateCourse = (id: string, payload: CoursePayload) =>
  apiRequest<Course>(`/courses/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
export const deleteCourse = (id: string) => apiRequest<{ message: string }>(`/courses/${id}`, { method: 'DELETE' });

export const addGrade = (courseId: string, payload: GradePayload & { name: string; weight: number }) =>
  apiRequest<GradeItem>(`/courses/${courseId}/grades`, { method: 'POST', body: JSON.stringify(payload) });
export const updateGrade = (id: string, payload: GradePayload) =>
  apiRequest<GradeItem>(`/grades/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
export const deleteGrade = (id: string) => apiRequest<{ message: string }>(`/grades/${id}`, { method: 'DELETE' });

export const getTimetable = (courseId: string) => apiRequest<TimetableSeries[]>(`/courses/${courseId}/timetable`);
export const createTimetable = (courseId: string, payload: TimetablePayload) =>
  apiRequest<{ seriesId: string; created: number }>(`/courses/${courseId}/timetable`, { method: 'POST', body: JSON.stringify(payload) });
export const updateSeries = (seriesId: string, payload: { startTime?: string; endTime?: string; title?: string; location?: string | null }) =>
  apiRequest<{ updated: number }>(`/timetable/series/${seriesId}`, { method: 'PATCH', body: JSON.stringify(payload) });
export const deleteSeries = (seriesId: string) => apiRequest<{ trashed: number }>(`/timetable/series/${seriesId}`, { method: 'DELETE' });

/** Câu mô tả kết quả "cần bao nhiêu điểm" (spec/10 §9.1). */
export function neededText(n: GradeNeeded, target: number | null): string {
  const t = target === null ? '' : fmtGrade(target);
  if (n.status === 'REACHED') return 'Đã đạt mục tiêu.';
  if (n.status === 'IMPOSSIBLE') return 'Không còn đủ điểm để đạt mục tiêu.';
  if (n.status === 'POSSIBLE') return `Để đạt mục tiêu ${t} cần ${fmtGrade(n.needed ?? 0)} điểm ở phần còn lại.`;
  return '';
}

/** 8.5 → "8,5" (dấu phẩy kiểu Việt Nam). */
export function fmtGrade(v: number | null | undefined): string {
  if (v === null || v === undefined) return '–';
  return String(Math.round(v * 100) / 100).replace('.', ',');
}
