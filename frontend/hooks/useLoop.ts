'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createReflection,
  getLibrary,
  LibraryParams,
  spawnBatch,
  getLoopBadges,
  getLoopObject,
  getPendingReflections,
  getReflectionHistory,
  HistoryParams,
  spawnFromNote,
  undoReflection,
} from '@/lib/loop-api';

export const LOOP_KEY = ['loop'];

export function useLoopInfo(id: string | null | undefined, enabled = true) {
  return useQuery({
    queryKey: ['loop', 'object', id],
    queryFn: () => getLoopObject(id as string),
    enabled: Boolean(id) && enabled,
  });
}

export function usePendingReflections(limit = 20, offset = 0, enabled = true, scope?: { spaceId?: string; courseId?: string }) {
  return useQuery({
    queryKey: ['loop', 'pending', limit, offset, scope?.spaceId ?? null, scope?.courseId ?? null],
    queryFn: () => getPendingReflections(limit, offset, scope),
    enabled,
  });
}

export function useReflectionHistory(params: HistoryParams) {
  return useQuery({
    queryKey: ['loop', 'history', params],
    queryFn: () => getReflectionHistory(params),
  });
}

export function useLoopBadges(spaceId: string | null | undefined) {
  return useQuery({
    queryKey: ['loop', 'badges', spaceId],
    queryFn: () => getLoopBadges(spaceId as string),
    enabled: Boolean(spaceId),
    select: (d) => d.items,
  });
}

/** Làm mới mọi dữ liệu có thể đổi sau khi đúc kết / hoàn tác (spec/05 §12). */
function useInvalidateAfterReflection() {
  const qc = useQueryClient();
  return () => {
    for (const key of [['loop'], ['objects'], ['study'], ['reports'], ['knowledge'], ['notifications'], ['dashboard']]) {
      qc.invalidateQueries({ queryKey: key });
    }
  };
}

export function useCreateReflection() {
  const invalidate = useInvalidateAfterReflection();
  return useMutation({ mutationFn: createReflection, onSuccess: invalidate });
}

export function useUndoReflection() {
  const invalidate = useInvalidateAfterReflection();
  return useMutation({ mutationFn: undoReflection, onSuccess: invalidate });
}

export function useSpawn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: spawnFromNote,
    onSuccess: () => {
      for (const key of [['loop'], ['objects'], ['knowledge'], ['kanban'], ['calendar'], ['spaces'], ['dashboard'], ['planning']]) {
        qc.invalidateQueries({ queryKey: key });
      }
    },
  });
}

export function useLibrary(params: LibraryParams) {
  return useQuery({ queryKey: ['loop', 'library', params], queryFn: () => getLibrary(params) });
}

export function useSpawnBatch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: spawnBatch,
    onSuccess: () => {
      for (const key of [['loop'], ['objects'], ['knowledge'], ['kanban'], ['calendar'], ['spaces'], ['dashboard'], ['planning']]) {
        qc.invalidateQueries({ queryKey: key });
      }
    },
  });
}
