'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getLearning, needLearning } from '@/lib/loop-api';

function useRefresh() {
  const qc = useQueryClient();
  return () => {
    for (const key of [['spaces'], ['objects'], ['calendar'], ['dashboard'], ['loop'], ['kanban'], ['planning']]) qc.invalidateQueries({ queryKey: key });
  };
}

export function useLearning(p: { spaceId?: string; status?: 'open' | 'done' }) {
  return useQuery({ queryKey: ['loop', 'learning', p], queryFn: () => getLearning(p) });
}

export function useNeedLearning() {
  const done = useRefresh();
  return useMutation({ mutationFn: needLearning, onSuccess: done });
}
