import { AiCancelledError, AiRequestError, GeminiProvider } from './ai.provider';
import { AiModelScheduler } from './ai-scheduler';

describe('AiModelScheduler — chống bắn ồ ạt, Soft-Cap RPM, Circuit Breaker & Hàng đợi', () => {
  it('U-SCH-01 tự chuyển sang model dự phòng khi model chính chạm trần mềm RPM (tránh dính 429)', () => {
    let now = 1_000_000;
    const sch = new AiModelScheduler(['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'], {
      softRpmPerModel: 3,
      minSpacingMs: 0,
      now: () => now,
    });

    // 3 lượt đầu dùng model chính
    for (let i = 0; i < 3; i++) {
      const { candidates } = sch.pickCandidates();
      expect(candidates[0]).toBe('gemini-3.5-flash-lite');
      sch.recordAttempt('gemini-3.5-flash-lite');
    }

    // Lượt thứ 4 chủ động chuyển sang model dự phòng 3.1-flash-lite
    const pick4 = sch.pickCandidates();
    expect(pick4.candidates[0]).toBe('gemini-3.1-flash-lite');

    // Sau 61 giây cửa sổ trượt hết hạn → model chính hồi phục về ưu tiên số 1
    now += 61_000;
    expect(sch.pickCandidates().candidates[0]).toBe('gemini-3.5-flash-lite');
  });

  it('U-SCH-02 Circuit Breaker: model dính 429 bị cách ly 65s, tăng dần nếu lặp lại; 503 nghỉ 20s', () => {
    let now = 2_000_000;
    const sch = new AiModelScheduler(['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'], {
      minSpacingMs: 0,
      now: () => now,
    });

    sch.recordFailure('gemini-3.5-flash-lite', 429);
    expect(sch.pickCandidates().candidates).toEqual(['gemini-3.1-flash-lite']);

    // Nếu cả 2 đều 429 → báo retryAfterSec > 0
    sch.recordFailure('gemini-3.1-flash-lite', 429);
    const none = sch.pickCandidates();
    expect(none.candidates).toEqual([]);
    expect(none.retryAfterSec).toBe(65);

    // Sau 66 giây cả 2 mở lại
    now += 66_000;
    expect(sch.pickCandidates().candidates).toEqual(['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite']);
  });

  it('U-SCH-03 Hàng đợi FIFO giới hạn song song + huỷ giữa chừng khi đang chờ không bị kẹt suất', async () => {
    const sch = new AiModelScheduler(['m1'], {
      maxConcurrent: 2,
      maxQueue: 1,
      maxQueueWaitMs: 5000,
      minSpacingMs: 0,
    });

    const rel1 = await sch.acquireSlot();
    const rel2 = await sch.acquireSlot();

    // Suất thứ 3 phải vào hàng đợi
    let queuedPos = 0;
    const ac3 = new AbortController();
    const p3 = sch.acquireSlot(ac3.signal, (pos) => (queuedPos = pos));
    expect(queuedPos).toBe(1);

    // Suất thứ 4 vượt maxQueue → từ chối ngay 429
    await expect(sch.acquireSlot()).rejects.toBeInstanceOf(AiRequestError);

    // Người chờ số 3 bấm Dừng → huỷ ngay và giải phóng hàng đợi
    ac3.abort();
    await expect(p3).rejects.toBeInstanceOf(AiCancelledError);
    expect(sch.getStats().queued).toBe(0);

    // Suất mới giờ lại vào chờ bình thường và nhận suất ngay khi rel1 trả
    const p5 = sch.acquireSlot();
    rel1();
    const rel5 = await p5;
    rel2();
    rel5();
    expect(sch.getStats().active).toBe(0);
  });

  it('U-SCH-04 GeminiProvider tự chuyển mượt sang gemini-3.1-flash-lite khi model chính trả 429', async () => {
    const origFetch = global.fetch;
    const calledUrls: string[] = [];
    const encoder = new TextEncoder();

    global.fetch = jest.fn(async (input: any) => {
      const url = String(input);
      calledUrls.push(url);
      if (url.includes('gemini-3.5-flash-lite')) {
        return new Response(JSON.stringify({ error: { code: 429 } }), { status: 429 });
      }
      const stream = new ReadableStream({
        start(controller) {
          controller.enqueue(encoder.encode('data: {"candidates":[{"content":{"parts":[{"text":"Xin chào từ dự phòng!"}]}}]}\n\n'));
          controller.close();
        },
      });
      return new Response(stream, { status: 200, headers: { 'content-type': 'text/event-stream' } });
    }) as any;

    try {
      const sch = new AiModelScheduler(['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'], { minSpacingMs: 0 });
      const provider = new GeminiProvider('fake-key', ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'], sch);
      const statuses: string[] = [];
      let out = '';
      for await (const c of provider.stream('sys', [{ role: 'user', content: 'hi' }], {
        maxTokens: 100,
        onStatus: (s) => statuses.push(s),
      })) {
        out += c;
      }
      expect(out).toBe('Xin chào từ dự phòng!');
      expect(calledUrls).toHaveLength(2);
      expect(calledUrls[0]).toContain('gemini-3.5-flash-lite');
      expect(calledUrls[1]).toContain('gemini-3.1-flash-lite');
      expect(statuses.some((s) => s.includes('dự phòng'))).toBe(true);
    } finally {
      global.fetch = origFetch;
    }
  });
});
