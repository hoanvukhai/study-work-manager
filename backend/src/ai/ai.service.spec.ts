import { HttpException } from '@nestjs/common';
import { AiService } from './ai.service';
import { AiProvider, AiRequestError } from './ai.provider';

function makeMocks(provider: AiProvider | null) {
  let count = 0;
  const prisma: any = {
    aiUsage: {
      findUnique: jest.fn(async () => (count > 0 ? { count } : null)),
      upsert: jest.fn(async () => {
        count += 1;
        return { count };
      }),
      update: jest.fn(async ({ data }: any) => {
        count = data.count;
        return { count };
      }),
    },
  };
  const contextBuilder: any = {
    build: jest.fn(async () => ({
      scope: 'space',
      scopeLabel: 'Đồ án',
      summaryLabel: 'Không gian «Đồ án» · 2 việc mở',
      contextText: '<du_lieu_nguoi_dung>[1] Viết báo cáo</du_lieu_nguoi_dung>',
      sources: [{ ref: 1, id: 'obj-1', type: 'TASK', title: 'Viết báo cáo', spaceId: 'sp-1', spaceName: 'Đồ án' }],
      activeSpaceId: 'sp-1',
      activeSpaceName: 'Đồ án',
      activeTaskId: 'obj-1',
      decks: [{ id: 'deck-1', title: 'Bộ thẻ Đồ án' }],
    })),
  };
  const service = new AiService(prisma, contextBuilder, provider);
  return { service, prisma, contextBuilder, getCount: () => count };
}

describe('AiService — khoá đồng thời, hoàn lượt khi lỗi & trích nguồn/bản nháp', () => {
  it('U-AIS-01 hoàn lượt AiUsage khi provider lỗi trước khi ra chữ', async () => {
    const failingProvider: AiProvider = {
      name: 'test',
      model: 'test-1',
      async *stream() {
        throw new AiRequestError('Quá tải tạm thời', 503, true);
      },
    };
    const { service, getCount } = makeMocks(failingProvider);
    const errors: any[] = [];
    await service.streamChat(
      'u1',
      { scope: 'space', spaceId: 'sp-1', messages: [{ role: 'user', content: 'Hỏi thử' }] },
      { status: jest.fn(), meta: jest.fn(), delta: jest.fn(), done: jest.fn(), error: (e) => errors.push(e) },
      new AbortController().signal,
    );
    expect(getCount()).toBe(0);
    expect(errors).toHaveLength(1);
    expect(errors[0].retryable).toBe(true);
    expect(errors[0].remainingToday).toBe(30);
  });

  it('U-AIS-02 hoàn lượt khi người dùng huỷ sớm và trích đúng nguồn + bản nháp khi thành công', async () => {
    const okProvider: AiProvider = {
      name: 'test',
      model: 'test-1',
      async *stream() {
        yield 'Xem mục [1] để bắt đầu.\n\n```orbit-draft\n';
        yield '{"kind":"steps","items":["Lập dàn ý","Viết chương 1"]}\n```';
      },
    };
    const { service, getCount } = makeMocks(okProvider);
    let donePayload: any = null;
    await service.streamChat(
      'u1',
      { scope: 'space', spaceId: 'sp-1', activeObjectId: 'obj-1', messages: [{ role: 'user', content: 'Chia bước giúp mình' }] },
      { status: jest.fn(), meta: jest.fn(), delta: jest.fn(), done: (d) => (donePayload = d), error: jest.fn() },
      new AbortController().signal,
    );
    expect(getCount()).toBe(1);
    expect(donePayload.text).toBe('Xem mục [1] để bắt đầu.');
    expect(donePayload.sources).toHaveLength(1);
    expect(donePayload.draft).toEqual({ kind: 'steps', items: ['Lập dàn ý', 'Viết chương 1'], targetTaskId: 'obj-1' });
  });

  it('U-AIS-03 chặn gọi đồng thời cùng 1 người dùng (429)', async () => {
    let release!: () => void;
    const slowProvider: AiProvider = {
      name: 'test',
      model: 'test-1',
      async *stream() {
        await new Promise<void>((r) => (release = r));
        yield 'Xong rồi nhé bạn ơi!';
      },
    };
    const { service } = makeMocks(slowProvider);
    const noop = { status: jest.fn(), meta: jest.fn(), delta: jest.fn(), done: jest.fn(), error: jest.fn() };
    const p1 = service.streamChat('u1', { scope: 'global', messages: [{ role: 'user', content: 'Câu 1' }] }, noop, new AbortController().signal);
    await new Promise((r) => setTimeout(r, 10));
    await expect(
      service.streamChat('u1', { scope: 'global', messages: [{ role: 'user', content: 'Câu 2' }] }, noop, new AbortController().signal),
    ).rejects.toBeInstanceOf(HttpException);
    release();
    await p1;
  });
});
