import { apiRequest } from './api';

const API = () => process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1';

const authHeaders = (): Record<string, string> => {
  if (typeof window === 'undefined') return {};
  const token = localStorage.getItem('accessToken');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export interface AiStatus {
  enabled: boolean;
  provider: string | null;
  model: string | null;
  dailyLimit: number;
  usedToday: number;
  remainingToday: number;
}

export interface AiSourceRef {
  ref: number;
  id: string;
  type: 'TASK' | 'NOTE' | 'EVENT' | 'DECK';
  title: string;
  spaceId?: string | null;
  spaceName?: string | null;
  kind?: 'note' | 'link' | 'diagram';
}

export type DraftPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export interface DraftTaskItem {
  title: string;
  priority?: DraftPriority;
  dueDate?: string;
}

export interface DraftEventItem {
  title: string;
  startAt: string; // YYYY-MM-DDTHH:mm
  endAt: string;   // YYYY-MM-DDTHH:mm
}

export interface DraftCardItem {
  front: string;
  back: string;
}

export type AiDraft =
  | { kind: 'tasks'; items: DraftTaskItem[] }
  | { kind: 'events'; items: DraftEventItem[] }
  | { kind: 'steps'; items: string[]; targetTaskId?: string }
  | { kind: 'cards'; items: DraftCardItem[] }
  | { kind: 'note'; title: string; body: string; sources?: string[] };

export type AiAttachmentKind = 'image' | 'pdf' | 'text';

export interface AiUploadedAttachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  kind: AiAttachmentKind;
  extractedChars?: number;
  truncated?: boolean;
  /** Ảnh xem trước cỡ nhỏ lưu cục bộ để hiển thị lại trong bong bóng tin nhắn */
  previewDataUrl?: string;
}

export interface AiChatMessagePayload {
  role: 'user' | 'assistant';
  content: string;
  attachmentIds?: string[];
}

export interface AiMetaPayload {
  scope: 'global' | 'space';
  scopeLabel: string;
  summaryLabel: string;
  sources: AiSourceRef[];
  activeSpaceId?: string;
  activeSpaceName?: string;
  activeTaskId?: string;
  decks: { id: string; title: string }[];
}

export interface AiDonePayload {
  text: string;
  draft: AiDraft | null;
  sources: AiSourceRef[];
  remainingToday: number;
  refunded?: boolean;
}

export interface AiErrorPayload {
  message: string;
  retryable: boolean;
  partial?: boolean;
  remainingToday?: number;
}

export interface AiStreamHandlers {
  onStatus?: (stage: 'context' | 'thinking' | 'writing', label: string) => void;
  onMeta?: (meta: AiMetaPayload) => void;
  onDelta?: (text: string) => void;
  onDone?: (done: AiDonePayload) => void;
  onError?: (err: AiErrorPayload) => void;
}

export const getAiStatus = () => apiRequest<AiStatus>('/ai/status');

const IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);

/**
 * Tạo ảnh thu nhỏ nhẹ (~5KB) cho lịch sử chat và tự thu gọn ảnh chụp lớn về ≤ 1600px trước khi tải lên.
 */
async function prepareImageFile(file: File): Promise<{ uploadFile: File; previewDataUrl?: string }> {
  if (typeof window === 'undefined' || !IMAGE_TYPES.has(file.type)) {
    return { uploadFile: file };
  }
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (!w || !h) {
          resolve({ uploadFile: file });
          return;
        }

        // 1. Tạo thumbnail 96px để lưu nhẹ trong phiên chat
        const thumbMax = 96;
        const thumbScale = Math.min(1, thumbMax / Math.max(w, h));
        const thumbCanvas = document.createElement('canvas');
        thumbCanvas.width = Math.max(1, Math.round(w * thumbScale));
        thumbCanvas.height = Math.max(1, Math.round(h * thumbScale));
        const tCtx = thumbCanvas.getContext('2d');
        tCtx?.drawImage(img, 0, 0, thumbCanvas.width, thumbCanvas.height);
        const previewDataUrl = thumbCanvas.toDataURL('image/jpeg', 0.72);

        // 2. Nén ảnh lớn (> 900KB hoặc cạnh > 1600px) về cạnh dài ≤ 1600px
        const maxDim = 1600;
        if (file.size <= 900 * 1024 && Math.max(w, h) <= maxDim) {
          resolve({ uploadFile: file, previewDataUrl });
          return;
        }

        const scale = Math.min(1, maxDim / Math.max(w, h));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(w * scale));
        canvas.height = Math.max(1, Math.round(h * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ uploadFile: file, previewDataUrl });
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const outMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        canvas.toBlob(
          (blob) => {
            if (!blob || blob.size >= file.size) {
              resolve({ uploadFile: file, previewDataUrl });
              return;
            }
            const compressed = new File([blob], file.name, { type: outMime, lastModified: Date.now() });
            resolve({ uploadFile: compressed, previewDataUrl });
          },
          outMime,
          0.86,
        );
      } catch {
        resolve({ uploadFile: file });
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve({ uploadFile: file });
    };
    img.src = url;
  });
}

/** Tải tối đa 3 tệp (Ảnh, PDF, .docx, .md, .txt, .csv) lên bộ đệm phiên của Trợ lý AI. */
export async function uploadAiAttachments(files: File[]): Promise<AiUploadedAttachment[]> {
  const prepared = await Promise.all(files.map((f) => prepareImageFile(f)));
  const fd = new FormData();
  for (const p of prepared) {
    fd.append('files', p.uploadFile, p.uploadFile.name);
  }

  const res = await fetch(`${API()}/ai/attachments`, {
    method: 'POST',
    headers: {
      ...authHeaders(),
    },
    body: fd,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = Array.isArray(data?.message) ? data.message.join(', ') : data?.message || `Không tải được tệp lên (${res.status})`;
    throw new Error(msg);
  }

  const items: AiUploadedAttachment[] = Array.isArray(data?.items) ? data.items : [];
  return items.map((item, idx) => ({
    ...item,
    ...(prepared[idx]?.previewDataUrl ? { previewDataUrl: prepared[idx].previewDataUrl } : {}),
  }));
}

/**
 * Mở luồng chat AI (SSE) qua fetch + ReadableStream, hỗ trợ AbortSignal (nút Dừng) và phân tách sự kiện an toàn.
 */
export async function streamAiChat(
  body: {
    scope: 'global' | 'space';
    spaceId?: string;
    activeObjectId?: string;
    messages: AiChatMessagePayload[];
  },
  handlers: AiStreamHandlers,
  signal?: AbortSignal,
): Promise<void> {
  let res: Response;
  try {
    res = await fetch(`${API()}/ai/chat/stream`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
        ...authHeaders(),
      },
      body: JSON.stringify(body),
      signal,
    });
  } catch (e) {
    if ((e as Error)?.name === 'AbortError' || signal?.aborted) return;
    handlers.onError?.({ message: 'Không kết nối được tới máy chủ, hãy kiểm tra mạng rồi thử lại', retryable: true });
    return;
  }

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const msg = Array.isArray(data?.message) ? data.message.join(', ') : data?.message || `Yêu cầu AI thất bại (${res.status})`;
    handlers.onError?.({ message: msg, retryable: res.status >= 500 || res.status === 429 });
    return;
  }

  if (!res.body) {
    handlers.onError?.({ message: 'Máy chủ không trả về luồng dữ liệu', retryable: true });
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let receivedTerminal = false;

  const dispatchBlock = (rawBlock: string) => {
    const lines = rawBlock.split(/\r?\n/);
    let eventName = 'message';
    const dataLines: string[] = [];
    for (const line of lines) {
      if (line.startsWith('event:')) eventName = line.slice(6).trim();
      else if (line.startsWith('data:')) dataLines.push(line.slice(5).trim());
    }
    if (dataLines.length === 0) return;
    let payload: any;
    try {
      payload = JSON.parse(dataLines.join('\n'));
    } catch {
      return;
    }
    if (eventName === 'status') handlers.onStatus?.(payload.stage, payload.label);
    else if (eventName === 'meta') handlers.onMeta?.(payload);
    else if (eventName === 'delta') handlers.onDelta?.(String(payload.text ?? ''));
    else if (eventName === 'done') {
      receivedTerminal = true;
      handlers.onDone?.(payload);
    } else if (eventName === 'error') {
      receivedTerminal = true;
      handlers.onError?.(payload);
    }
  };

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const blocks = buffer.split(/\r?\n\r?\n/);
      buffer = blocks.pop() ?? '';
      for (const b of blocks) {
        if (b.trim()) dispatchBlock(b);
      }
    }
    if (buffer.trim()) dispatchBlock(buffer);
    if (!receivedTerminal && !signal?.aborted) {
      handlers.onError?.({ message: 'Kết nối bị gián đoạn trước khi hoàn tất', retryable: true, partial: true });
    }
  } catch (e) {
    if ((e as Error)?.name === 'AbortError' || signal?.aborted) return;
    handlers.onError?.({ message: 'Kết nối AI bị gián đoạn giữa chừng', retryable: true, partial: true });
  } finally {
    try {
      reader.releaseLock();
    } catch {
      /* ignore */
    }
  }
}
