'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useReflectionOptional } from '@/components/loop/ReflectionProvider';
import {
  getKanbanView,
  getCalendarView,
  getDashboardSummary,
  moveKanbanCard,
} from '@/lib/views-api';

export function useKanban(spaceId?: string, courseId?: string) {
  return useQuery({
    queryKey: ['kanban', spaceId, courseId],
    queryFn: () => getKanbanView(spaceId, courseId),
  });
}

export function useCalendar(params?: { from?: string; to?: string; spaceId?: string; courseId?: string; kinds?: string }) {
  return useQuery({
    queryKey: ['calendar', params],
    queryFn: () => getCalendarView(params),
  });
}

export function useDashboardSummary() {
  return useQuery({
    queryKey: ['dashboard'],
    queryFn: () => getDashboardSummary(),
  });
}

/**
 * Kéo thả thẻ Kanban. Thả sang cột Xong mà đáng đúc kết thì hiện toast mời (hoặc hộp thoại) giống khi sửa trạng thái ở nơi khác.
 */
export function useMoveKanbanCard(options?: { reflectionMode?: 'dialog' | 'toast' | 'none' }) {
  const qc = useQueryClient();
  const reflection = useReflectionOptional();
  const mode = options?.reflectionMode ?? 'toast';
  return useMutation({
    mutationFn: moveKanbanCard,
    onSuccess: (data) => {
      for (const key of [['objects'], ['kanban'], ['dashboard'], ['planning'], ['calendar'], ['loop'], ['spaces']]) {
        qc.invalidateQueries({ queryKey: key });
      }
      if (data?.reflection?.prompt && mode !== 'none') {
        reflection?.offer({ id: data.id, title: data.title, type: data.type }, data.reflection, mode);
      }
    },
  });
}
