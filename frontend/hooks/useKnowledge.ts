'use client';

import { useQuery } from '@tanstack/react-query';
import type { ObjectType } from '@/lib/objects-api';
import { getKnowledgeGraph } from '@/lib/knowledge-api';

export function useKnowledgeGraph(spaceId?: string, types?: ObjectType[]) {
  return useQuery({
    queryKey: ['knowledge', 'graph', spaceId ?? 'all', types?.join(',') ?? 'all'],
    queryFn: () => getKnowledgeGraph(spaceId, types),
  });
}
