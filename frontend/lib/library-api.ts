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
  /** Nguồn của ghi chú (QD-61): đường dẫn và loại (video, liên kết). Ghi chú không có nguồn: null. */
  url?: string | null;
  kind?: LibraryKind | null;
  /** Việc, sự kiện, bộ thẻ đã nối (G-1): vài mục đầu và tổng số. */
  links: { id: string; type: ObjectType; title: string; status: string | null }[];
  linkCount: number;
}

/** Loại nguồn của ghi chú (QD-61). Không có loại «tệp» vì app không nhận tải tệp lên (QD-45). */
export type LibraryKind = 'video' | 'link';

export interface LibraryParams {
  spaceId?: string;
  type?: 'NOTE';
  /** Chỉ ghi chú có nguồn loại này (tab Liên kết, Video của khu Ghi chú). */
  kind?: LibraryKind;
  /** Chỉ ghi chú nối với mục này (G-1). */
  linkedTo?: string;
  /** Nối với loại nào, hoặc `none`: chưa nối với việc, sự kiện, bộ thẻ nào (G-1). */
  link?: 'task' | 'event' | 'deck' | 'none';
  /** `cards`: chỉ mục có thẻ đến hạn ôn. */
  has?: 'cards';
  sort?: 'updated' | 'title';
  search?: string;
  limit?: number;
  offset?: number;
}

/** Ghi chú kèm số thẻ ôn; lọc theo nguồn bằng `kind` (QD-61). */
export const getLibrary = (p: LibraryParams = {}) => {
  const q = new URLSearchParams();
  Object.entries(p).forEach(([k, v]) => v !== undefined && v !== '' && q.set(k, String(v)));
  const qs = q.toString();
  return apiRequest<{ total: number; items: LibraryItem[] }>(`/library${qs ? `?${qs}` : ''}`);
};
