'use client';

import { useQuery } from '@tanstack/react-query';
import type { ObjectType } from '@/lib/objects-api';
import { getKnowledgeGraph } from '@/lib/knowledge-api';

/** Khoá bộ nhớ đệm của bản đồ (để cập nhật vị trí ngay khi kéo, QD-59). */
export const graphQueryKey = (spaceId?: string, types?: ObjectType[], includeId?: string) => [
  'knowledge',
  'graph',
  spaceId ?? 'all',
  types?.join(',') ?? 'all',
  includeId ?? '',
];

export function useKnowledgeGraph(spaceId?: string, types?: ObjectType[], includeId?: string, opts?: { enabled?: boolean }) {
  return useQuery({
    queryKey: graphQueryKey(spaceId, types, includeId),
    queryFn: () => getKnowledgeGraph(spaceId, types, includeId),
    enabled: opts?.enabled ?? true,
  });
}
