'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getKanbanView,
  getCalendarView,
  getDashboardSummary,
  moveKanbanCard,
} from '@/lib/views-api';

export function useKanban(spaceId?: string) {
  return useQuery({
    queryKey: ['kanban', spaceId],
    queryFn: () => getKanbanView(spaceId),
  });
}

export function useCalendar(
  params?: { from?: string; to?: string; spaceId?: string; expand?: boolean },
  opts?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: ['calendar', params],
    queryFn: () => getCalendarView(params),
    placeholderData: keepPreviousData,
    enabled: opts?.enabled ?? true,
  });
}

export function useDashboardSummary() {
  return useQuery({
    queryKey: ['dashboard'],
    queryFn: () => getDashboardSummary(),
  });
}

/** Kéo thả thẻ Kanban. */
export function useMoveKanbanCard() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: moveKanbanCard,
    onSuccess: () => {
      for (const key of [['objects'], ['kanban'], ['dashboard'], ['planning'], ['calendar'], ['spaces']]) {
        qc.invalidateQueries({ queryKey: key });
      }
    },
  });
}
