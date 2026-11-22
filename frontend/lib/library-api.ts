import { apiRequest } from './api';
import type { ObjectType } from './objects-api';

export interface LibraryItem {
  id: string;
  type: ObjectType;
  title: string;
  excerpt: string;
  updatedAt: string;
  spaces: { id: string; name: string; icon: string }[];
  cards: { total: number; due: number };
  /** Chỉ Tài liệu: đường dẫn và loại (video, liên kết, khác = chưa có link). Ghi chú: null. */
  url?: string | null;
  kind?: LibraryKind | null;
}

/** Không còn loại «tệp» vì app không nhận tải tệp lên (QD-45). */
export type LibraryKind = 'video' | 'link' | 'other';

export interface LibraryParams {
  spaceId?: string;
  type?: 'NOTE' | 'REFERENCE';
  /** Loại tài liệu (Thư viện): video, liên kết, khác. */
  kind?: LibraryKind;
  /** `cards`: chỉ mục có thẻ đến hạn ôn. */
  has?: 'cards';
  sort?: 'updated' | 'title';
  search?: string;
  limit?: number;
  offset?: number;
}

/** Ghi chú (`type=NOTE`) hoặc Thư viện (`type=REFERENCE`), kèm số thẻ ôn. */
export const getLibrary = (p: LibraryParams = {}) => {
  const q = new URLSearchParams();
  Object.entries(p).forEach(([k, v]) => v !== undefined && v !== '' && q.set(k, String(v)));
  const qs = q.toString();
  return apiRequest<{ total: number; items: LibraryItem[] }>(`/library${qs ? `?${qs}` : ''}`);
};
