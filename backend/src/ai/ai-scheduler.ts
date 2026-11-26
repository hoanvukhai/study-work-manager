// Bộ điều phối lưu lượng AI chống bắn ồ ạt (Traffic Shaping + Circuit Breaker + Multi-Model Failover).
// Đảm bảo:
// 1. Mỗi model có trần mềm RPM riêng (mặc định 12/phút, thấp hơn trần cứng 15 RPM của gói Free) để tự chuyển sang model dự phòng TRƯỚC khi dính 429.
// 2. Circuit Breaker theo model: dính 429 → nghỉ 65s (tăng dần nếu lặp lại), dính 502/503/529 → nghỉ 20s.
// 3. Hàng đợi FIFO có giới hạn + giãn nhịp (pacing 350ms) + giới hạn số luồng song song toàn máy chủ để tránh dồn request ồ ạt.

import { AiCancelledError, AiRequestError } from './ai.provider';

export interface SchedulerConfig {
  /** Trần mềm số lượt / phút cho từng model (mặc định 12 < trần cứng 15). */
  softRpmPerModel?: number;
  /** Số luồng gọi AI song song tối đa toàn máy chủ (mặc định 3). */
  maxConcurrent?: number;
  /** Số yêu cầu tối đa được phép xếp hàng chờ (mặc định 10). */
  maxQueue?: number;
  /** Thời gian chờ hàng đợi tối đa tính bằng ms (mặc định 10000ms). */
  maxQueueWaitMs?: number;
  /** Khoảng giãn tối thiểu giữa 2 lần phát request lên nhà cung cấp (mặc định 350ms). */
  minSpacingMs?: number;
  /** Cho phép inject đồng hồ giả trong unit test. */
  now?: () => number;
}

interface ModelHealth {
  name: string;
  /** Dấu thời gian (ms) các lượt gọi trong 60 giây gần nhất. */
  timestamps: number[];
  /** Thời điểm (ms) được phép dùng lại sau lỗi 429/503. */
  cooldownUntil: number;
  /** Số lần dính 429 liên tiếp để tăng dần thời gian nghỉ (65s -> 180s -> 600s). */
  consecutive429: number;
}

interface QueueWaiter {
  resolve: () => void;
  reject: (err: Error) => void;
  timer: NodeJS.Timeout;
  cleanupAbort: () => void;
}

const RPM_WINDOW_MS = 60_000;
const COOLDOWN_429_STEPS_MS = [65_000, 180_000, 600_000];
const COOLDOWN_TRANSIENT_MS = 20_000;

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0) return Promise.resolve();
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

export class AiModelScheduler {
  private readonly models: ModelHealth[];
  private readonly softRpm: number;
  private readonly maxConcurrent: number;
  private readonly maxQueue: number;
  private readonly maxQueueWaitMs: number;
  private readonly minSpacingMs: number;
  private readonly now: () => number;

  private active = 0;
  private lastDispatchAt = 0;
  private readonly queue: QueueWaiter[] = [];

  constructor(modelNames: string[], cfg: SchedulerConfig = {}) {
    const unique = Array.from(new Set(modelNames.map((m) => m.trim()).filter(Boolean)));
    this.models = unique.map((name) => ({ name, timestamps: [], cooldownUntil: 0, consecutive429: 0 }));
    this.softRpm = cfg.softRpmPerModel ?? Number(process.env.AI_MODEL_RPM_SOFT_CAP ?? 12);
    this.maxConcurrent = cfg.maxConcurrent ?? Number(process.env.AI_MAX_CONCURRENT ?? 3);
    this.maxQueue = cfg.maxQueue ?? Number(process.env.AI_MAX_QUEUE ?? 10);
    this.maxQueueWaitMs = cfg.maxQueueWaitMs ?? Number(process.env.AI_QUEUE_WAIT_MS ?? 10000);
    this.minSpacingMs = cfg.minSpacingMs ?? Number(process.env.AI_MIN_SPACING_MS ?? 350);
    this.now = cfg.now ?? (() => Date.now());
  }

  get modelNames(): string[] {
    return this.models.map((m) => m.name);
  }

  private prune(m: ModelHealth, t: number) {
    m.timestamps = m.timestamps.filter((ts) => t - ts < RPM_WINDOW_MS);
  }

  /**
   * Trả về danh sách ứng viên model theo thứ tự ưu tiên để thử lần lượt:
   * 1. Model khoẻ (không cooldown) VÀ còn ngân sách RPM mềm (< softRpm) — ưu tiên thứ tự khai báo (chính -> dự phòng).
   * 2. Nếu mọi model khoẻ đều chạm trần mềm nhưng không cooldown: chọn model có số lượt trong 60s ít nhất.
   * 3. Nếu tất cả đều đang cooldown: trả về mảng rỗng (kèm thời gian chờ ngắn nhất).
   */
  pickCandidates(exclude = new Set<string>()): { candidates: string[]; retryAfterSec: number } {
    const t = this.now();
    const healthyUnderCap: ModelHealth[] = [];
    const healthyOverCap: ModelHealth[] = [];
    let soonestCooldown = Number.POSITIVE_INFINITY;

    for (const m of this.models) {
      if (exclude.has(m.name)) continue;
      this.prune(m, t);
      if (m.cooldownUntil > t) {
        soonestCooldown = Math.min(soonestCooldown, m.cooldownUntil - t);
        continue;
      }
      if (m.timestamps.length < this.softRpm) {
        healthyUnderCap.push(m);
      } else {
        healthyOverCap.push(m);
      }
    }

    healthyOverCap.sort((a, b) => a.timestamps.length - b.timestamps.length);
    const candidates = [...healthyUnderCap, ...healthyOverCap].map((m) => m.name);
    const retryAfterSec = candidates.length === 0 && Number.isFinite(soonestCooldown) ? Math.max(1, Math.ceil(soonestCooldown / 1000)) : 0;
    return { candidates, retryAfterSec };
  }

  recordAttempt(modelName: string) {
    const m = this.models.find((x) => x.name === modelName);
    if (!m) return;
    const t = this.now();
    this.prune(m, t);
    m.timestamps.push(t);
  }

  recordSuccess(modelName: string) {
    const m = this.models.find((x) => x.name === modelName);
    if (!m) return;
    m.consecutive429 = 0;
    m.cooldownUntil = 0;
  }

  recordFailure(modelName: string, statusCode?: number) {
    const m = this.models.find((x) => x.name === modelName);
    if (!m) return;
    const t = this.now();
    if (statusCode === 429) {
      const idx = Math.min(m.consecutive429, COOLDOWN_429_STEPS_MS.length - 1);
      m.cooldownUntil = t + COOLDOWN_429_STEPS_MS[idx];
      m.consecutive429 += 1;
    } else if (statusCode === 502 || statusCode === 503 || statusCode === 504 || statusCode === 529) {
      m.cooldownUntil = t + COOLDOWN_TRANSIENT_MS;
    }
  }

  /**
   * Xin suất thực thi (giới hạn luồng song song + hàng đợi FIFO + giãn nhịp chống bắn ồ ạt).
   * Trả về hàm `release()` bắt buộc phải gọi trong `finally`.
   */
  async acquireSlot(signal?: AbortSignal, onQueued?: (position: number) => void): Promise<() => void> {
    if (signal?.aborted) throw new AiCancelledError();

    if (this.active >= this.maxConcurrent) {
      if (this.queue.length >= this.maxQueue) {
        throw new AiRequestError('Hệ thống AI đang rất bận, vui lòng thử lại sau vài giây', 429, true);
      }
      const pos = this.queue.length + 1;
      onQueued?.(pos);

      await new Promise<void>((resolve, reject) => {
        const waiter: QueueWaiter = {
          resolve: () => {
            clearTimeout(waiter.timer);
            waiter.cleanupAbort();
            resolve();
          },
          reject: (err) => {
            clearTimeout(waiter.timer);
            waiter.cleanupAbort();
            reject(err);
          },
          timer: setTimeout(() => {
            const idx = this.queue.indexOf(waiter);
            if (idx >= 0) this.queue.splice(idx, 1);
            waiter.cleanupAbort();
            reject(new AiRequestError('Hàng đợi AI đang đông, bạn hãy bấm Thử lại nhé', 429, true));
          }, this.maxQueueWaitMs),
          cleanupAbort: () => {},
        };

        const onAbort = () => {
          const idx = this.queue.indexOf(waiter);
          if (idx >= 0) this.queue.splice(idx, 1);
          clearTimeout(waiter.timer);
          reject(new AiCancelledError());
        };
        signal?.addEventListener('abort', onAbort, { once: true });
        waiter.cleanupAbort = () => signal?.removeEventListener('abort', onAbort);
        this.queue.push(waiter);
      });
    } else {
      this.active += 1;
    }

    let released = false;
    const release = () => {
      if (released) return;
      released = true;
      const next = this.queue.shift();
      if (next) {
        // Giữ nguyên biến `active` và chuyển suất trực tiếp cho người chờ kế tiếp
        next.resolve();
      } else {
        this.active = Math.max(0, this.active - 1);
      }
    };

    // Giãn nhịp (pacing): tránh nhiều request chạm Gemini trong cùng 1 mili-giây
    try {
      const t = this.now();
      const waitMs = this.lastDispatchAt + this.minSpacingMs - t;
      this.lastDispatchAt = Math.max(t, this.lastDispatchAt + this.minSpacingMs);
      if (waitMs > 0) {
        await sleep(waitMs, signal);
      }
    } catch (e) {
      release();
      throw e;
    }

    return release;
  }

  getStats() {
    const t = this.now();
    return {
      active: this.active,
      queued: this.queue.length,
      models: this.models.map((m) => {
        this.prune(m, t);
        return {
          name: m.name,
          rpmUsed: m.timestamps.length,
          softRpm: this.softRpm,
          coolingDown: m.cooldownUntil > t,
        };
      }),
    };
  }
}
