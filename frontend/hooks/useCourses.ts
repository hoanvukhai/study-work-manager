'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  addGrade,
  createCourse,
  createTimetable,
  deleteCourse,
  deleteGrade,
  deleteSeries,
  getCourse,
  getCourseSummary,
  getCourses,
  getTimetable,
  updateCourse,
  updateGrade,
  updateSeries,
} from '@/lib/courses-api';
import { getLearning, needLearning } from '@/lib/loop-api';

export const COURSES_KEY = ['courses'];

export function useCourses(spaceId?: string, includeArchived = false, enabled = true) {
  return useQuery({
    queryKey: [...COURSES_KEY, 'list', spaceId ?? 'all', includeArchived],
    queryFn: () => getCourses({ spaceId, includeArchived }),
    enabled,
  });
}

export function useCourseSummary(spaceId?: string) {
  return useQuery({ queryKey: [...COURSES_KEY, 'summary', spaceId ?? 'all'], queryFn: () => getCourseSummary(spaceId) });
}

export function useCourse(id?: string) {
  return useQuery({ queryKey: [...COURSES_KEY, 'one', id], queryFn: () => getCourse(id as string), enabled: Boolean(id) });
}

export function useTimetable(courseId?: string) {
  return useQuery({ queryKey: [...COURSES_KEY, 'timetable', courseId], queryFn: () => getTimetable(courseId as string), enabled: Boolean(courseId) });
}

/** Mọi thay đổi về môn, điểm, lịch học làm mới các danh sách liên quan. */
function useRefresh() {
  const qc = useQueryClient();
  return () => {
    for (const key of [COURSES_KEY, ['spaces'], ['objects'], ['calendar'], ['dashboard'], ['loop'], ['kanban'], ['planning']]) qc.invalidateQueries({ queryKey: key });
  };
}

export function useCreateCourse() {
  const done = useRefresh();
  return useMutation({ mutationFn: createCourse, onSuccess: done });
}
export function useUpdateCourse() {
  const done = useRefresh();
  return useMutation({ mutationFn: ({ id, payload }: { id: string; payload: Parameters<typeof updateCourse>[1] }) => updateCourse(id, payload), onSuccess: done });
}
export function useDeleteCourse() {
  const done = useRefresh();
  return useMutation({ mutationFn: deleteCourse, onSuccess: done });
}
export function useAddGrade() {
  const done = useRefresh();
  return useMutation({ mutationFn: ({ courseId, payload }: { courseId: string; payload: Parameters<typeof addGrade>[1] }) => addGrade(courseId, payload), onSuccess: done });
}
export function useUpdateGrade() {
  const done = useRefresh();
  return useMutation({ mutationFn: ({ id, payload }: { id: string; payload: Parameters<typeof updateGrade>[1] }) => updateGrade(id, payload), onSuccess: done });
}
export function useDeleteGrade() {
  const done = useRefresh();
  return useMutation({ mutationFn: deleteGrade, onSuccess: done });
}
export function useCreateTimetable() {
  const done = useRefresh();
  return useMutation({ mutationFn: ({ courseId, payload }: { courseId: string; payload: Parameters<typeof createTimetable>[1] }) => createTimetable(courseId, payload), onSuccess: done });
}
export function useUpdateSeries() {
  const done = useRefresh();
  return useMutation({ mutationFn: ({ seriesId, payload }: { seriesId: string; payload: Parameters<typeof updateSeries>[1] }) => updateSeries(seriesId, payload), onSuccess: done });
}
export function useDeleteSeries() {
  const done = useRefresh();
  return useMutation({ mutationFn: deleteSeries, onSuccess: done });
}

export function useLearning(p: { spaceId?: string; courseId?: string; status?: 'open' | 'done' }) {
  return useQuery({ queryKey: ['loop', 'learning', p], queryFn: () => getLearning(p) });
}

export function useNeedLearning() {
  const done = useRefresh();
  return useMutation({ mutationFn: needLearning, onSuccess: done });
}
