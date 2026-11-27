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
  /** Đường dẫn nguồn đính kèm đầu tiên của ghi chú (nếu có). */
  url?: string | null;
  /** Toàn bộ danh sách các đường dẫn nguồn đính kèm của ghi chú (tối đa 10). */
  sources?: string[];
  /** Loại mục trong khu Ghi chú: `diagram` (sơ đồ), hoặc `null` (ghi chú văn bản, kể cả có gắn nguồn). */
  kind?: 'diagram' | null;
  /** Việc, sự kiện, bộ thẻ đã nối (G-1): vài mục đầu và tổng số. */
  links: { id: string; type: ObjectType; title: string; status: string | null }[];
  linkCount: number;
}

/** Bộ lọc tab của khu Ghi chú: ghi chú văn bản (kể cả có nguồn) hoặc sơ đồ. */
export type LibraryKind = 'note' | 'diagram';

export interface LibraryParams {
  spaceId?: string;
  type?: 'NOTE';
  /** Lọc theo tab trong khu Ghi chú (Ghi chú, Sơ đồ). */
  kind?: LibraryKind;
  /** Chỉ ghi chú nối với mục này (G-1). */
  linkedTo?: string;
  /** Nối với loại nào, hoặc `none`: chưa nối với việc, sự kiện, bộ thẻ nào (G-1). */
  link?: 'task' | 'event' | 'deck' | 'none';
  /** `cards`: chỉ mục có thẻ đến hạn ôn; `source`: chỉ ghi chú có gắn nguồn URL. */
  has?: 'cards' | 'source';
  sort?: 'updated' | 'title';
  search?: string;
  limit?: number;
  offset?: number;
}

/** Kho ghi chú: ghi chú chữ, liên kết và sơ đồ; lọc bằng `kind`. */
export const getLibrary = (p: LibraryParams = {}) => {
  const q = new URLSearchParams();
  Object.entries(p).forEach(([k, v]) => v !== undefined && v !== '' && q.set(k, String(v)));
  const qs = q.toString();
  return apiRequest<{ total: number; items: LibraryItem[] }>(`/library${qs ? `?${qs}` : ''}`);
};
