'use client';

import { useQuery } from '@tanstack/react-query';
import { getKnowledgeGraph } from '@/lib/knowledge-api';

export function useKnowledgeGraph(spaceId?: string, courseId?: string) {
  return useQuery({
    queryKey: ['knowledge', 'graph', spaceId ?? 'all', courseId ?? 'all'],
    queryFn: () => getKnowledgeGraph(spaceId, courseId),
  });
}
