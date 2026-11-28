'use client';

import { useQuery } from '@tanstack/react-query';
import { getLibrary, type LibraryParams } from '@/lib/library-api';

export function useLibrary(params: LibraryParams) {
  return useQuery({ queryKey: ['library', params], queryFn: () => getLibrary(params) });
}
