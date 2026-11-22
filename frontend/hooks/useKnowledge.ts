'use client';

import { useQuery } from '@tanstack/react-query';
import type { ObjectType } from '@/lib/objects-api';
import { getKnowledgeGraph } from '@/lib/knowledge-api';

export function useKnowledgeGraph(spaceId?: string, type?: ObjectType) {
  return useQuery({
    queryKey: ['knowledge', 'graph', spaceId ?? 'all', type ?? 'all'],
    queryFn: () => getKnowledgeGraph(spaceId, type),
  });
}
