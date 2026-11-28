import { HttpException } from '@nestjs/common';
import AdmZip = require('adm-zip');
import { AiAttachmentService } from './ai-attachment.service';
import { AiService } from './ai.service';
import { AiChatMessage, AiProvider, AiRequestError } from './ai.provider';

function makeMocks(provider: AiProvider | null, attachments = new AiAttachmentService()) {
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
  const service = new AiService(prisma, contextBuilder, provider, attachments);
  return { service, prisma, contextBuilder, attachments, getCount: () => count };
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

  it('U-AIS-04 đọc tệp ảnh đa phương thức + bóc chữ từ .docx, cô lập tệp theo userId', async () => {
    const zip = new AdmZip();
    zip.addFile(
      'word/document.xml',
      Buffer.from(
        '<?xml version="1.0"?><w:document><w:body><w:p><w:r><w:t>Đề cương môn Trí tuệ nhân tạo</w:t></w:r></w:p><w:tr><w:tc><w:t>Thứ 2</w:t></w:tc><w:tc><w:t>07:00</w:t></w:tc></w:tr></w:body></w:document>',
        'utf8',
      ),
    );
    const docxBuf = zip.toBuffer();
    const pngBuf = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

    let capturedMsgs: AiChatMessage[] = [];
    const inspectProvider: AiProvider = {
      name: 'test',
      model: 'test-mm',
      async *stream(_sys, msgs) {
        capturedMsgs = msgs;
        yield 'Đã đọc ảnh và đề cương thành công.';
      },
    };
    const { service, attachments, getCount } = makeMocks(inspectProvider);
    const uploaded = attachments.ingestFiles('u1', [
      { originalname: 'tkb.png', mimetype: 'image/png', size: pngBuf.length, buffer: pngBuf },
      { originalname: 'de-cuong.docx', mimetype: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', size: docxBuf.length, buffer: docxBuf },
    ]);
    expect(uploaded.items).toHaveLength(2);
    expect(uploaded.items[0].kind).toBe('image');
    expect(uploaded.items[1].kind).toBe('text');

    // Người dùng u2 không thể lấy attachmentId của u1 (bị từ chối và hoàn lượt)
    const u2Errors: any[] = [];
    await service.streamChat(
      'u2',
      { scope: 'global', messages: [{ role: 'user', content: '', attachmentIds: [uploaded.items[0].id] }] },
      { status: jest.fn(), meta: jest.fn(), delta: jest.fn(), done: jest.fn(), error: (e) => u2Errors.push(e) },
      new AbortController().signal,
    );
    expect(u2Errors).toHaveLength(1);
    expect(getCount()).toBe(0);

    // Người dùng u1 gửi không cần gõ chữ (chỉ đính kèm 2 tệp) → tự động truyền inline image + thẻ <tep_dinh_kem>
    let doneData: any = null;
    await service.streamChat(
      'u1',
      {
        scope: 'space',
        spaceId: 'sp-1',
        messages: [{ role: 'user', content: '', attachmentIds: uploaded.items.map((x) => x.id) }],
      },
      { status: jest.fn(), meta: jest.fn(), delta: jest.fn(), done: (d) => (doneData = d), error: jest.fn() },
      new AbortController().signal,
    );
    expect(doneData?.text).toContain('Đã đọc ảnh và đề cương');
    expect(capturedMsgs).toHaveLength(1);
    expect(capturedMsgs[0].attachments).toHaveLength(1);
    expect(capturedMsgs[0].attachments?.[0].mimeType).toBe('image/png');
    expect(capturedMsgs[0].content).toContain('<tep_dinh_kem ten="de-cuong.docx">');
    expect(capturedMsgs[0].content).toContain('Đề cương môn Trí tuệ nhân tạo');
    expect(capturedMsgs[0].content).toContain('Thứ 2 | 07:00');
  });
});
