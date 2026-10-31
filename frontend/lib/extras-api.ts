import { apiRequest } from './api';

const API = () => process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1';
const tokenHeader = (): Record<string, string> => {
  const t = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
  return t ? { Authorization: `Bearer ${t}` } : {};
};

async function upload<T>(path: string, form: FormData): Promise<T> {
  const res = await fetch(`${API()}${path}`, { method: 'POST', headers: tokenHeader(), body: form });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(Array.isArray(data?.message) ? data.message.join(', ') : data?.message || 'Tải lên thất bại');
  return data as T;
}

// ---------- B3: tệp đính kèm ----------
export interface AttachmentItem {
  id: string;
  objectId: string;
  fileName: string;
  mime: string;
  sizeBytes: number;
  createdAt: string;
  inline: boolean;
}
export const listAttachments = (objectId: string) => apiRequest<AttachmentItem[]>(`/objects/${objectId}/attachments`);
export const uploadAttachment = (objectId: string, file: File) => {
  const f = new FormData();
  f.append('file', file);
  return upload<AttachmentItem>(`/objects/${objectId}/attachments`, f);
};
export const deleteAttachment = (id: string) => apiRequest<{ message: string }>(`/attachments/${id}`, { method: 'DELETE' });

/** Mở/tải tệp qua fetch có đăng nhập rồi chuyển thành đường dẫn tạm (vì <a href> không gửi được token). */
export async function fetchAttachmentBlob(id: string, mode: 'download' | 'view'): Promise<{ url: string; revoke: () => void }> {
  const res = await fetch(`${API()}/attachments/${id}/${mode}`, { headers: tokenHeader() });
  if (!res.ok) throw new Error('Không mở được tệp');
  const url = URL.createObjectURL(await res.blob());
  return { url, revoke: () => URL.revokeObjectURL(url) };
}

// ---------- B1: AI ----------
export interface AiStatus {
  enabled: boolean;
  provider: string | null;
  remainingToday: number;
}
export const getAiStatus = () => apiRequest<AiStatus>('/ai/status');
export const aiLessonDraft = (objectId: string) => apiRequest<{ draft: string }>('/ai/lesson-draft', { method: 'POST', body: JSON.stringify({ objectId }) });
export const aiCards = (noteId: string) => apiRequest<{ cards: { front: string; back: string }[] }>('/ai/cards', { method: 'POST', body: JSON.stringify({ noteId }) });
export const aiWeeklySummary = (offset: number) => apiRequest<{ paragraph: string }>('/ai/weekly-summary', { method: 'POST', body: JSON.stringify({ offset }) });

// ---------- B2: thông báo đẩy ----------
export const getPushPublicKey = () => apiRequest<{ publicKey: string | null }>('/push/public-key');
export const subscribePush = (sub: PushSubscriptionJSON) => apiRequest('/push/subscriptions', { method: 'POST', body: JSON.stringify(sub) });
export const unsubscribePush = (endpoint: string) => apiRequest('/push/subscriptions', { method: 'DELETE', body: JSON.stringify({ endpoint }) });
export const testPush = () => apiRequest<{ sent: number; configured: boolean }>('/push/test', { method: 'POST' });

// ---------- B4: gợi ý xếp lịch ----------
export interface ScheduleBlock {
  taskId: string;
  title: string;
  start: string;
  end: string;
  reason: string;
}
export interface ScheduleResult {
  blocks: ScheduleBlock[];
  unplaced: { taskId: string; title: string; minutesLeft: number; reason: string }[];
}
export const getScheduleSuggestions = (days = 7) => apiRequest<ScheduleResult>(`/planning/schedule-suggestions?days=${days}`);
export const acceptScheduleBlocks = (blocks: { taskId: string; start: string; end: string }[]) =>
  apiRequest<{ created: { id: string; taskId: string }[] }>('/planning/schedule-suggestions/accept', { method: 'POST', body: JSON.stringify({ blocks }) });

// ---------- B7: nhập Markdown ----------
export const importMarkdown = (files: File[], spaceId?: string) => {
  const f = new FormData();
  files.forEach((file) => f.append('files', file));
  if (spaceId) f.append('spaceId', spaceId);
  return upload<{ created: number; skipped: { file: string; reason: string }[] }>('/import/markdown', f);
};

// ---------- C1-lite: chia sẻ chỉ xem ----------
export const getShareStatus = (spaceId: string) => apiRequest<{ shared: boolean }>(`/spaces/${spaceId}/share-link`);
export const createShareLink = (spaceId: string) => apiRequest<{ token: string; url: string }>(`/spaces/${spaceId}/share-link`, { method: 'POST' });
export const revokeShareLink = (spaceId: string) => apiRequest<{ revoked: number }>(`/spaces/${spaceId}/share-link`, { method: 'DELETE' });
export interface SharedSpaceView {
  space: { name: string; icon: string; color: string; goal: string | null; dueDate: string | null };
  sharedBy: string;
  objects: {
    id: string;
    type: 'TASK' | 'NOTE' | 'EVENT' | 'REFERENCE';
    title: string;
    description: string | null;
    status: string | null;
    priority: string | null;
    dueDate: string | null;
    startAt: string | null;
    endAt: string | null;
    url: string | null;
  }[];
}
export const getSharedSpace = (token: string) => apiRequest<SharedSpaceView>(`/shared/${encodeURIComponent(token)}`);
