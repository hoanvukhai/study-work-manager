// Bộ chuyển đổi nhà cung cấp AI (không thêm SDK, gọi HTTP bằng fetch).
// Hỗ trợ: đa lượt (messages[]), Streaming SSE, điều phối 2+ model (Soft-Cap RPM + Circuit Breaker + Hàng đợi FIFO chống bắn ồ ạt),
// tách 2 mức timeout (chờ chữ đầu tiên vs. khoảng nghỉ giữa các nhịp chữ) và Huỷ qua AbortSignal.
// Mặc định TẮT (AI_PROVIDER=none).

import { AiModelScheduler } from './ai-scheduler';

export const AI_PROVIDER = Symbol('AI_PROVIDER');

export interface AiInlinePart {
  mimeType: string;
  base64: string;
  name: string;
}

export interface AiChatMessage {
  role: 'user' | 'assistant';
  content: string;
  attachments?: AiInlinePart[];
}

export interface AiStreamOptions {
  maxTokens: number;
  /** Chờ chữ đầu tiên từ nhà cung cấp (mặc định 15s). */
  firstByteTimeoutMs?: number;
  /** Khoảng nghỉ tối đa giữa 2 nhịp chữ đang stream (mặc định 12s). */
  idleTimeoutMs?: number;
  /** Trần thời gian tổng cho toàn bộ một phản hồi (mặc định 60s). */
  totalTimeoutMs?: number;
  /** Tín hiệu huỷ từ người dùng (nút Dừng / đóng kết nối). */
  signal?: AbortSignal;
  /** Thông báo tiến độ khi xếp hàng hoặc chuyển model dự phòng. */
  onStatus?: (label: string) => void;
}

export interface AiProvider {
  readonly name: string;
  readonly model: string;
  readonly models?: string[];
  stream(system: string, messages: AiChatMessage[], opts: AiStreamOptions): AsyncGenerator<string>;
}

export class AiTimeoutError extends Error {
  constructor(
    message: string,
    public readonly phase: 'first-byte' | 'idle' | 'total' = 'first-byte',
  ) {
    super(message);
  }
}

export class AiCancelledError extends Error {
  constructor(message = 'Người dùng đã dừng phản hồi') {
    super(message);
  }
}

export class AiRequestError extends Error {
  constructor(
    message: string,
    public readonly statusCode?: number,
    public readonly retryable = false,
  ) {
    super(message);
  }
}

const DEFAULT_FIRST_BYTE_MS = () => Number(process.env.AI_FIRST_BYTE_TIMEOUT_MS ?? 15000);
const DEFAULT_IDLE_MS = () => Number(process.env.AI_IDLE_TIMEOUT_MS ?? 12000);
const DEFAULT_TOTAL_MS = () => Number(process.env.AI_TOTAL_TIMEOUT_MS ?? 60000);

const TRANSIENT_STATUSES = new Set([429, 502, 503, 504, 529]);

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new AiCancelledError());
    const t = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(t);
      reject(new AiCancelledError());
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

/**
 * Mở 1 kết nối SSE tới nhà cung cấp với tách timeout chờ byte đầu tiên và trần tổng.
 * Khi có nhiều model dự phòng (`allowSameModelRetry = false`), lỗi 429/503 sẽ chuyển ngay sang model tiếp theo thay vì đập lại model vừa lỗi.
 */
async function openStream(
  url: string,
  headers: Record<string, string>,
  body: unknown,
  opts: AiStreamOptions,
  allowSameModelRetry: boolean,
): Promise<{ res: Response; cleanup: () => void; ctrl: AbortController; reasonRef: { kind: 'none' | 'user' | 'first-byte' | 'idle' | 'total' } }> {
  const firstByteMs = opts.firstByteTimeoutMs ?? DEFAULT_FIRST_BYTE_MS();
  const totalMs = opts.totalTimeoutMs ?? DEFAULT_TOTAL_MS();
  const maxAttempts = allowSameModelRetry ? 2 : 1;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    if (opts.signal?.aborted) throw new AiCancelledError();

    const ctrl = new AbortController();
    const reasonRef: { kind: 'none' | 'user' | 'first-byte' | 'idle' | 'total' } = { kind: 'none' };

    const onUserAbort = () => {
      reasonRef.kind = 'user';
      ctrl.abort();
    };
    opts.signal?.addEventListener('abort', onUserAbort, { once: true });

    const firstTimer = setTimeout(() => {
      if (reasonRef.kind === 'none') {
        reasonRef.kind = 'first-byte';
        ctrl.abort();
      }
    }, firstByteMs);

    const totalTimer = setTimeout(() => {
      if (reasonRef.kind === 'none') {
        reasonRef.kind = 'total';
        ctrl.abort();
      }
    }, totalMs);

    const cleanup = () => {
      clearTimeout(firstTimer);
      clearTimeout(totalTimer);
      opts.signal?.removeEventListener('abort', onUserAbort);
    };

    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'text/event-stream', ...headers },
        body: JSON.stringify(body),
        signal: ctrl.signal,
      });

      clearTimeout(firstTimer);

      if (!res.ok) {
        const retryable = TRANSIENT_STATUSES.has(res.status);
        cleanup();
        // Chỉ tự retry trên cùng model cho lỗi mạng/quá tải thoáng qua (502/503/529), KHÔNG đập lại cùng model khi 429
        if (allowSameModelRetry && res.status !== 429 && retryable && attempt === 0) {
          await sleep(600 + Math.floor(Math.random() * 400), opts.signal);
          continue;
        }
        const errHint =
          res.status === 401 || res.status === 403
            ? 'Khoá API AI không hợp lệ hoặc không đủ quyền'
            : res.status === 404
              ? 'Không tìm thấy mô hình AI đã cấu hình (kiểm tra AI_MODEL)'
              : res.status === 429
                ? 'Dịch vụ AI đang chạm giới hạn tốc độ, hãy thử lại sau vài giây'
                : `Dịch vụ AI trả lỗi (${res.status}), hãy thử lại`;
        throw new AiRequestError(errHint, res.status, retryable);
      }

      if (!res.body) {
        cleanup();
        throw new AiRequestError('Dịch vụ AI không trả về luồng dữ liệu', 502, true);
      }

      return { res, cleanup, ctrl, reasonRef };
    } catch (e) {
      cleanup();
      if (e instanceof AiCancelledError || reasonRef.kind === 'user' || opts.signal?.aborted) {
        throw new AiCancelledError();
      }
      if (reasonRef.kind === 'first-byte') {
        throw new AiTimeoutError('AI phản hồi chậm hơn bình thường, hãy thử lại', 'first-byte');
      }
      if (reasonRef.kind === 'total') {
        throw new AiTimeoutError('Phản hồi AI quá dài, đã tự ngắt để đảm bảo ổn định', 'total');
      }
      if (e instanceof AiRequestError) throw e;
      if (allowSameModelRetry && attempt === 0) {
        await sleep(700, opts.signal);
        continue;
      }
      throw new AiRequestError('Không kết nối được tới dịch vụ AI, hãy thử lại', undefined, true);
    }
  }

  throw new AiRequestError('Không kết nối được tới dịch vụ AI', undefined, true);
}

/**
 * Đọc dòng SSE (`data: ...`) từ ReadableStream với Idle Timeout (reset mỗi lần nhận chunk).
 */
async function* readSseDataLines(
  res: Response,
  ctrl: AbortController,
  reasonRef: { kind: 'none' | 'user' | 'first-byte' | 'idle' | 'total' },
  idleMs: number,
  cleanup: () => void,
  userSignal?: AbortSignal,
): AsyncGenerator<string> {
  const reader = res.body!.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let idleTimer: NodeJS.Timeout | null = null;

  const armIdle = () => {
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      if (reasonRef.kind === 'none') {
        reasonRef.kind = 'idle';
        ctrl.abort();
      }
    }, idleMs);
  };

  try {
    armIdle();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      armIdle();
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const payload = trimmed.slice(5).trim();
        if (!payload || payload === '[DONE]') continue;
        yield payload;
      }
    }
    const tail = buffer.trim();
    if (tail.startsWith('data:')) {
      const payload = tail.slice(5).trim();
      if (payload && payload !== '[DONE]') yield payload;
    }
  } catch (e) {
    if (reasonRef.kind === 'user' || userSignal?.aborted) throw new AiCancelledError();
    if (reasonRef.kind === 'idle') throw new AiTimeoutError('Kết nối AI bị chững giữa chừng', 'idle');
    if (reasonRef.kind === 'total') throw new AiTimeoutError('Phản hồi AI quá dài, đã tạm dừng', 'total');
    throw new AiRequestError('Kết nối AI bị gián đoạn giữa chừng', undefined, true);
  } finally {
    if (idleTimer) clearTimeout(idleTimer);
    try {
      reader.releaseLock();
    } catch {
      /* ignore */
    }
    cleanup();
  }
}

function shouldFailover(err: unknown): boolean {
  if (err instanceof AiCancelledError) return false;
  if (err instanceof AiTimeoutError) return err.phase === 'first-byte';
  if (err instanceof AiRequestError) {
    if (err.statusCode === 401 || err.statusCode === 403) return false;
    return err.retryable || err.statusCode === 404;
  }
  return false;
}

export class GeminiProvider implements AiProvider {
  readonly name = 'gemini';
  readonly model: string;
  readonly models: string[];
  private readonly scheduler: AiModelScheduler;

  constructor(
    private readonly apiKey: string,
    models: string[],
    scheduler?: AiModelScheduler,
  ) {
    const clean = Array.from(new Set(models.map((m) => m.trim()).filter(Boolean)));
    this.models = clean.length > 0 ? clean : ['gemini-3.5-flash-lite'];
    this.model = this.models[0];
    this.scheduler = scheduler ?? new AiModelScheduler(this.models);
  }

  async *stream(system: string, messages: AiChatMessage[], opts: AiStreamOptions): AsyncGenerator<string> {
    const release = await this.scheduler.acquireSlot(opts.signal, (pos) => {
      opts.onStatus?.(pos <= 1 ? 'Hệ thống đang xử lý lượt trước, sắp đến lượt bạn…' : `Đang xếp hàng thứ ${pos}, vui lòng đợi giây lát…`);
    });

    try {
      const tried = new Set<string>();
      let lastErr: unknown = null;

      while (true) {
        const { candidates, retryAfterSec } = this.scheduler.pickCandidates(tried);
        if (candidates.length === 0) {
          if (lastErr) throw lastErr;
          throw new AiRequestError(
            `Dịch vụ AI đang tạm nghỉ do chạm giới hạn phút, bạn thử lại sau khoảng ${retryAfterSec} giây nhé`,
            429,
            true,
          );
        }

        const chosen = candidates[0];
        tried.add(chosen);
        const hasMoreBackups = candidates.length > 1;
        if (tried.size > 1) {
          opts.onStatus?.('Đang chuyển sang mô hình dự phòng…');
        }

        this.scheduler.recordAttempt(chosen);

        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(chosen)}:streamGenerateContent?alt=sse`;
        const body = {
          systemInstruction: { parts: [{ text: system }] },
          contents: messages.map((m) => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [
              ...(m.role === 'user' && m.attachments && m.attachments.length > 0
                ? m.attachments.map((att) => ({
                    inlineData: { mimeType: att.mimeType, data: att.base64 },
                  }))
                : []),
              { text: m.content },
            ],
          })),
          generationConfig: { maxOutputTokens: opts.maxTokens },
        };

        let emittedAny = false;
        try {
          const { res, cleanup, ctrl, reasonRef } = await openStream(url, { 'x-goog-api-key': this.apiKey }, body, opts, !hasMoreBackups);
          const idleMs = opts.idleTimeoutMs ?? DEFAULT_IDLE_MS();
          for await (const raw of readSseDataLines(res, ctrl, reasonRef, idleMs, cleanup, opts.signal)) {
            try {
              const json = JSON.parse(raw);
              const parts = json?.candidates?.[0]?.content?.parts;
              if (Array.isArray(parts)) {
                for (const p of parts) {
                  if (typeof p?.text === 'string' && p.text) {
                    emittedAny = true;
                    yield p.text;
                  }
                }
              }
            } catch {
              /* bỏ qua khung SSE không phải JSON */
            }
          }
          this.scheduler.recordSuccess(chosen);
          return;
        } catch (err) {
          const statusCode = err instanceof AiRequestError ? err.statusCode : undefined;
          this.scheduler.recordFailure(chosen, statusCode);
          lastErr = err;
          if (!emittedAny && shouldFailover(err)) {
            continue;
          }
          throw err;
        }
      }
    } finally {
      release();
    }
  }
}

export class AnthropicProvider implements AiProvider {
  readonly name = 'anthropic';
  readonly model: string;
  readonly models: string[];
  private readonly scheduler: AiModelScheduler;

  constructor(
    private readonly apiKey: string,
    models: string[],
    scheduler?: AiModelScheduler,
  ) {
    const clean = Array.from(new Set(models.map((m) => m.trim()).filter(Boolean)));
    this.models = clean.length > 0 ? clean : ['claude-haiku-5-5'];
    this.model = this.models[0];
    this.scheduler = scheduler ?? new AiModelScheduler(this.models);
  }

  async *stream(system: string, messages: AiChatMessage[], opts: AiStreamOptions): AsyncGenerator<string> {
    const release = await this.scheduler.acquireSlot(opts.signal, (pos) => {
      opts.onStatus?.(pos <= 1 ? 'Hệ thống đang xử lý lượt trước, sắp đến lượt bạn…' : `Đang xếp hàng thứ ${pos}, vui lòng đợi giây lát…`);
    });

    try {
      const tried = new Set<string>();
      let lastErr: unknown = null;

      while (true) {
        const { candidates, retryAfterSec } = this.scheduler.pickCandidates(tried);
        if (candidates.length === 0) {
          if (lastErr) throw lastErr;
          throw new AiRequestError(`Dịch vụ AI đang chạm giới hạn tốc độ, thử lại sau ${retryAfterSec} giây`, 429, true);
        }

        const chosen = candidates[0];
        tried.add(chosen);
        const hasMoreBackups = candidates.length > 1;
        if (tried.size > 1) opts.onStatus?.('Đang chuyển sang mô hình dự phòng…');

        this.scheduler.recordAttempt(chosen);
        let emittedAny = false;

        try {
          const formattedMessages = messages.map((m) => {
            if (m.role === 'user' && m.attachments && m.attachments.length > 0) {
              const blocks: Array<Record<string, unknown>> = m.attachments.map((att) =>
                att.mimeType === 'application/pdf'
                  ? {
                      type: 'document',
                      source: { type: 'base64', media_type: 'application/pdf', data: att.base64 },
                    }
                  : {
                      type: 'image',
                      source: { type: 'base64', media_type: att.mimeType, data: att.base64 },
                    },
              );
              blocks.push({ type: 'text', text: m.content });
              return { role: m.role, content: blocks };
            }
            return { role: m.role, content: m.content };
          });
          const { res, cleanup, ctrl, reasonRef } = await openStream(
            'https://api.anthropic.com/v1/messages',
            { 'x-api-key': this.apiKey, 'anthropic-version': '2023-06-01' },
            { model: chosen, max_tokens: opts.maxTokens, stream: true, system, messages: formattedMessages },
            opts,
            !hasMoreBackups,
          );
          const idleMs = opts.idleTimeoutMs ?? DEFAULT_IDLE_MS();
          for await (const raw of readSseDataLines(res, ctrl, reasonRef, idleMs, cleanup, opts.signal)) {
            try {
              const json = JSON.parse(raw);
              if (json?.type === 'content_block_delta' && typeof json?.delta?.text === 'string' && json.delta.text) {
                emittedAny = true;
                yield json.delta.text;
              }
            } catch {
              /* ignore */
            }
          }
          this.scheduler.recordSuccess(chosen);
          return;
        } catch (err) {
          const statusCode = err instanceof AiRequestError ? err.statusCode : undefined;
          this.scheduler.recordFailure(chosen, statusCode);
          lastErr = err;
          if (!emittedAny && shouldFailover(err)) continue;
          throw err;
        }
      }
    } finally {
      release();
    }
  }
}

/**
 * Nhà cung cấp mô phỏng (CHỈ kích hoạt khi đặt tường minh AI_PROVIDER=mock, phục vụ kiểm thử luồng SSE & bản nháp).
 */
export class MockAiProvider implements AiProvider {
  readonly name = 'mock';
  readonly model = 'mock-stream';
  readonly models = ['mock-stream'];

  async *stream(_system: string, messages: AiChatMessage[], opts: AiStreamOptions): AsyncGenerator<string> {
    const last = (messages[messages.length - 1]?.content ?? '').toLowerCase();
    let reply =
      'Dựa trên dữ liệu hiện tại [1], mình đã tổng hợp nhanh các điểm chính cho bạn:\n\n' +
      '- **Trọng tâm trước mắt:** Ưu tiên xử lý các mục gần hạn trước để giữ nhịp độ đều.\n' +
      '- **Gợi ý tiếp theo:** Bạn có thể hỏi sâu hơn về từng mục hoặc nhờ mình lập danh sách việc / thẻ ôn cụ thể.';

    if (last.includes('thẻ') || last.includes('flashcard') || last.includes('ôn tập')) {
      reply =
        'Mình đã soạn sẵn **3 thẻ ôn tập nháp** dựa trên ngữ cảnh hiện tại [1]. Bạn xem qua, bỏ chọn thẻ không cần rồi bấm **Thêm vào Bộ thẻ**:\n\n' +
        '```orbit-draft\n' +
        JSON.stringify({
          kind: 'cards',
          items: [
            { front: 'Mục tiêu chính của ngữ cảnh này là gì?', back: 'Tập trung hoàn thành đúng hạn và nắm chắc khái niệm cốt lõi.' },
            { front: 'Chu kỳ ôn tập ngắt quãng giúp ích gì?', back: 'Giúp ghi nhớ lâu hơn bằng cách nhắc lại ngay trước thời điểm sắp quên.' },
            { front: 'Nguyên tắc an toàn của trợ lý AI trong Orbit?', back: 'AI chỉ soạn bản nháp, người dùng bấm Áp dụng mới lưu vào dữ liệu thật.' },
          ],
        }) +
        '\n```';
    } else if (last.includes('bước') || last.includes('chia nhỏ')) {
      reply =
        'Mình gợi ý chia công việc này thành **3 bước ngắn, làm được ngay**:\n\n' +
        '```orbit-draft\n' +
        JSON.stringify({
          kind: 'steps',
          items: ['Đọc lại yêu cầu và chốt phạm vi chính', 'Hoàn thiện bản nháp phần cốt lõi', 'Rà soát lỗi và kiểm tra lại trước khi nộp'],
        }) +
        '\n```';
    } else if (last.includes('tạo việc') || last.includes('lập việc') || last.includes('kế hoạch')) {
      reply =
        'Dưới đây là **2 việc gợi ý** để bạn triển khai ngay:\n\n' +
        '```orbit-draft\n' +
        JSON.stringify({
          kind: 'tasks',
          items: [
            { title: 'Rà soát các mục ưu tiên tuần này', priority: 'HIGH' },
            { title: 'Tổng hợp ghi chú trọng tâm trước hạn', priority: 'MEDIUM' },
          ],
        }) +
        '\n```';
    } else if (last.includes('lưu thành ghi chú') || last.includes('tạo ghi chú')) {
      reply =
        'Mình đã soạn sẵn một **bản nháp Ghi chú** để bạn lưu lại:\n\n' +
        '```orbit-draft\n' +
        JSON.stringify({
          kind: 'note',
          title: 'Tổng hợp nhanh từ Trợ lý AI',
          body: '## Điểm chính\n- Tập trung vào các mục quan trọng nhất trong tuần.\n- Tách nhỏ đầu việc lớn để dễ theo dõi tiến độ.',
        }) +
        '\n```';
    }

    const chunks = reply.match(/.{1,18}/gs) ?? [reply];
    for (const c of chunks) {
      if (opts.signal?.aborted) throw new AiCancelledError();
      await sleep(15, opts.signal);
      yield c;
    }
  }
}

function parseList(raw: string | undefined): string[] {
  return (raw ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Chọn nhà cung cấp & danh sách model (chính + dự phòng) theo biến môi trường; null = AI tắt. */
export function createProviderFromEnv(): AiProvider | null {
  const kind = (process.env.AI_PROVIDER ?? 'none').toLowerCase().trim();
  if (kind === 'mock') return new MockAiProvider();
  const key = process.env.AI_API_KEY?.trim();
  if (!key || kind === 'none') return null;

  const extraFallbacks = parseList(process.env.AI_FALLBACK_MODELS);

  if (kind === 'anthropic') {
    const primary = process.env.AI_MODEL?.trim() || 'claude-haiku-5-5';
    return new AnthropicProvider(key, [primary, ...extraFallbacks]);
  }
  if (kind === 'gemini') {
    const primary = process.env.AI_MODEL?.trim() || 'gemini-3.5-flash-lite';
    // Mặc định ghép sẵn gemini-3.1-flash-lite làm model dự phòng (thêm 15 RPM / 500 RPD miễn phí riêng biệt)
    const fallbacks = extraFallbacks.length > 0 ? extraFallbacks : primary === 'gemini-3.5-flash-lite' ? ['gemini-3.1-flash-lite'] : [];
    return new GeminiProvider(key, [primary, ...fallbacks]);
  }
  return null;
}
