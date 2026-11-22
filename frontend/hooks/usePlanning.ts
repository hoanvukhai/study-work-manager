'use client';

import { useQuery } from '@tanstack/react-query';
import { getPlanOverview } from '@/lib/planning-api';

export const PLANNING_QUERY_KEY = ['planning'];

export function usePlanOverview() {
  return useQuery({
    queryKey: PLANNING_QUERY_KEY,
    queryFn: getPlanOverview,
  });
}

