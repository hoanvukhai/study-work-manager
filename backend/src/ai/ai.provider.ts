// Bộ chuyển đổi nhà cung cấp AI (không thêm SDK, gọi HTTP bằng fetch). Mặc định TẮT (AI_PROVIDER=none).

export const AI_PROVIDER = Symbol('AI_PROVIDER');

export interface AiCompleteOptions {
  maxTokens: number;
  /** Yêu cầu trả JSON (nhà cung cấp hỗ trợ thì bật chế độ JSON). */
  json?: boolean;
}

export interface AiProvider {
  readonly name: string;
  complete(system: string, user: string, opts: AiCompleteOptions): Promise<string>;
}

export class AiTimeoutError extends Error {}
export class AiRequestError extends Error {}

const timeoutMs = () => Number(process.env.AI_TIMEOUT_MS ?? 20000);

async function post(url: string, headers: Record<string, string>, body: unknown): Promise<any> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs());
  try {
    const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body), signal: ctrl.signal });
    if (!res.ok) throw new AiRequestError(`Nhà cung cấp AI trả mã ${res.status}`);
    return await res.json();
  } catch (e) {
    if (e instanceof AiRequestError) throw e;
    if ((e as Error)?.name === 'AbortError') throw new AiTimeoutError('AI phản hồi quá lâu');
    throw new AiRequestError('Không gọi được dịch vụ AI');
  } finally {
    clearTimeout(timer);
  }
}

export class AnthropicProvider implements AiProvider {
  readonly name = 'anthropic';
  constructor(private readonly apiKey: string, private readonly model: string) {}
  async complete(system: string, user: string, opts: AiCompleteOptions): Promise<string> {
    const data = await post(
      'https://api.anthropic.com/v1/messages',
      { 'x-api-key': this.apiKey, 'anthropic-version': '2023-06-01' },
      { model: this.model, max_tokens: opts.maxTokens, system, messages: [{ role: 'user', content: user }] },
    );
    return String(data?.content?.[0]?.text ?? '');
  }
}

export class GeminiProvider implements AiProvider {
  readonly name = 'gemini';
  constructor(private readonly apiKey: string, private readonly model: string) {}
  async complete(system: string, user: string, opts: AiCompleteOptions): Promise<string> {
    const data = await post(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(this.model)}:generateContent`,
      { 'x-goog-api-key': this.apiKey },
      {
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: user }] }],
        generationConfig: { maxOutputTokens: opts.maxTokens, ...(opts.json && { responseMimeType: 'application/json' }) },
      },
    );
    return String(data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '');
  }
}

/** Chọn nhà cung cấp theo biến môi trường; null = AI tắt. */
export function createProviderFromEnv(): AiProvider | null {
  const kind = (process.env.AI_PROVIDER ?? 'none').toLowerCase();
  const key = process.env.AI_API_KEY;
  if (!key || kind === 'none') return null;
  if (kind === 'anthropic') return new AnthropicProvider(key, process.env.AI_MODEL ?? 'claude-haiku-5-5');
  if (kind === 'gemini') return new GeminiProvider(key, process.env.AI_MODEL ?? 'gemini-3.5-flash-lite');
  return null;
}
