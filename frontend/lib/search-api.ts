import { apiRequest } from './api';

export type SearchGroupType = 'TASK' | 'NOTE' | 'EVENT' | 'DECK' | 'CARD';

export interface SearchResultItem {
  id: string;
  title: string;
  snippet?: string;
  deckId?: string;
  deckTitle?: string;
  kind?: 'PLAIN' | 'MILESTONE';
  status?: string;
}

export interface SearchGroup {
  type: SearchGroupType;
  total: number;
  items: SearchResultItem[];
}

export interface SearchResponse {
  groups: SearchGroup[];
}

/** Tìm nhanh toàn bộ mục và thẻ trong một Không gian (QD-91). */
export const searchInSpace = (spaceId: string, q: string, signal?: AbortSignal) => {
  const params = new URLSearchParams({ spaceId, q });
  return apiRequest<SearchResponse>(`/search?${params.toString()}`, { signal });
};
