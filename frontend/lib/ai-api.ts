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
  | { kind: 'note'; title: string; body: string };

export interface AiChatMessagePayload {
  role: 'user' | 'assistant';
  content: string;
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
