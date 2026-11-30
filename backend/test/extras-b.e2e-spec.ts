// Nhiều lượt nhập ghi chú trong file này: nới giới hạn 10 lần / phút (QD-98), đặt trước khi nạp AppModule
process.env.THROTTLE_IMPORT_LIMIT = '30';

import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import AdmZip = require('adm-zip');
import * as webpush from 'web-push';
import { AppModule } from '../src/app.module';
import { AllExceptionsFilter } from '../src/common/filters/http-exception.filter';
import { PrismaService } from '../src/prisma/prisma.service';
import { NotificationsService } from '../src/notifications/notifications.service';
import { MailService } from '../src/mail/mail.service';
import { AI_PROVIDER } from '../src/ai/ai.provider';
import { makeApi, D, H } from './helpers';

jest.mock('web-push', () => ({ setVapidDetails: jest.fn(), sendNotification: jest.fn() }));

describe('Mở rộng bậc B + C1-lite (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let api: ReturnType<typeof makeApi>;
  const aiCalls: string[] = [];
  let aiReply = 'Bài học nháp từ AI.';
  const mail = { send: jest.fn().mockResolvedValue(undefined), isConfigured: true };

  beforeAll(async () => {
    process.env.VAPID_PUBLIC_KEY = 'BPublicKeyForTests';
    process.env.VAPID_PRIVATE_KEY = 'privateKeyForTests';
    process.env.AI_DAILY_LIMIT = '3';
    const mod = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(AI_PROVIDER)
      .useValue({
        name: 'mock',
        model: 'mock-model',
        async *stream(system: string, messages: { role: string; content: string }[]) {
          aiCalls.push(`${system}\n---\n${messages.map((m) => m.content).join('\n')}`);
          yield aiReply;
        },
      })
      .overrideProvider(MailService)
      .useValue(mail)
      .compile();
    app = mod.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalFilters(new AllExceptionsFilter());
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));
    await app.init();
    prisma = app.get(PrismaService);
    api = makeApi(app);
  });
  afterAll(async () => {
    await app.close();
  });

  describe('B4 — gợi ý xếp lịch', () => {
    it('E-PB-01 gợi ý một khối 60 phút cho mỗi việc sắp đến hạn (không còn ước lượng), nhận thì tạo sự kiện; gợi ý lại không trùng', async () => {
      const u = await api.newUser();
      const s = await api.space(u.token, 'Đồ án');
      const a = await api.create(u.token, { type: 'TASK', title: 'Viết chương 2', dueDate: new Date(Date.now() + 2 * D).toISOString(), spaceId: s.id });
      await api.create(u.token, { type: 'TASK', title: 'Không có hạn' });
      await api.create(u.token, { type: 'TASK', title: 'Hạn còn xa', dueDate: new Date(Date.now() + 30 * D).toISOString() });
      await api.create(u.token, { type: 'TASK', title: 'Việc nhỏ', dueDate: new Date(Date.now() + 3 * D).toISOString() });

      const sug = (await api.get(u.token, '/planning/schedule-suggestions?days=7').expect(200)).body;
      const titles = sug.blocks.map((b: { title: string }) => b.title);
      expect(titles).toContain('Viết chương 2');
      expect(titles).toContain('Việc nhỏ');
      expect(titles).not.toContain('Không có hạn');
      expect(titles).not.toContain('Hạn còn xa');
      const mine = sug.blocks.filter((b: { taskId: string }) => b.taskId === a.id);
      const total = mine.reduce((m: number, b: { start: string; end: string }) => m + (new Date(b.end).getTime() - new Date(b.start).getTime()) / 60000, 0);
      expect(total).toBe(60);
      expect(new Date(mine[mine.length - 1].end).getTime()).toBeLessThanOrEqual(new Date(a.dueDate).getTime());

      const res = (await api.post(u.token, '/planning/schedule-suggestions/accept', { blocks: mine.map((b: any) => ({ taskId: b.taskId, start: b.start, end: b.end })) }).expect(201)).body;
      expect(res.created).toHaveLength(mine.length);
      const ev = await prisma.object.findFirst({ where: { id: res.created[0].id } });
      expect(ev).toMatchObject({ type: 'EVENT', title: '⏱ Viết chương 2' });
      expect((ev!.metadata as { blockFor: string }).blockFor).toBe(a.id);
      expect((await prisma.spaceObject.findMany({ where: { objectId: ev!.id } })).map((p) => p.spaceId)).toEqual([s.id]);
      const again = (await api.get(u.token, '/planning/schedule-suggestions?days=7').expect(200)).body;
      expect(again.blocks.map((b: { taskId: string }) => b.taskId)).not.toContain(a.id);
    });

    it('E-PB-02 tham số sai → 400; việc của người khác không nhận được', async () => {
      const u = await api.newUser();
      const o = await api.newUser();
      await api.get(u.token, '/planning/schedule-suggestions?days=99').expect(400);
      await api.get(u.token, '/planning/schedule-suggestions?dayStart=8h').expect(400);
      await api.get(u.token, '/planning/schedule-suggestions?dayStart=10:00&dayEnd=10:10').expect(400);
      const t = await api.create(o.token, { type: 'TASK', title: 'Của người khác', estimatedMinutes: 30 });
      await api.post(u.token, '/planning/schedule-suggestions/accept', { blocks: [{ taskId: t.id, start: new Date().toISOString(), end: new Date(Date.now() + H).toISOString() }] }).expect(400);
    });
  });

  describe('B5 — email', () => {
    it('E-ML-01 bật emailDigest thì gửi đúng một thư khi tạo bản tin; tắt hoặc chạy lại thì không gửi', async () => {
      const notifications = app.get(NotificationsService);
      const on = await api.newUser();
      const off = await api.newUser();
      const unverified = await api.newUser();
      await prisma.user.update({ where: { id: on.id }, data: { emailVerifiedAt: new Date() } });
      await api.patch(on.token, '/notifications/settings', { emailDigest: true }).expect(200);
      await api.patch(unverified.token, '/notifications/settings', { emailDigest: true }).expect(200);
      for (const u of [on, off, unverified]) await api.create(u.token, { type: 'TASK', title: 'Hôm nay', dueDate: new Date().toISOString() });
      mail.send.mockClear();
      const now = new Date();
      await notifications.sendDailyDigest(now);
      await notifications.sendDailyDigest(now);
      const to = mail.send.mock.calls.map((c) => c[0].to);
      expect(to.filter((x) => x === on.email)).toHaveLength(1);
      expect(to).not.toContain(off.email);
      expect(to).not.toContain(unverified.email); // QD-94: email chưa xác thực không nhận bản tin qua thư
      const msg = mail.send.mock.calls.find((c) => c[0].to === on.email)![0];
      expect(msg.subject).toContain('Orbit');
      expect(msg.text).toContain('Muốn tắt email này');
      const st = (await api.get(on.token, '/notifications/settings').expect(200)).body;
      expect(st).toMatchObject({ emailDigest: true, emailWeekly: false });
    });
  });

  describe('B7 — nhập Markdown / Obsidian', () => {
    it('E-IM-01 nhiều tệp .md: tiêu đề từ H1, front-matter bị bỏ, [[ ]] thành liên kết thường giữa các ghi chú, thẻ ôn tạo ra, tệp lạ bị bỏ qua', async () => {
      const u = await api.newUser();
      const s = await api.space(u.token, 'Nhập');
      const res = await api
        .up(u.token, '/import/markdown')
        .field('spaceId', s.id)
        .attach('files', Buffer.from('---\ntags: [x]\n---\n# Docker\nXem [[Kubernetes]].\nImage là gì? :: Khuôn.'), 'docker.md')
        .attach('files', Buffer.from('Nội dung không có H1'), 'Kubernetes.md')
        .attach('files', Buffer.from('   '), 'rong.md')
        .attach('files', Buffer.from('x'), 'anh.png')
        .expect(201);
      expect(res.body.created).toBe(2);
      expect(res.body.skipped.map((x: { file: string }) => x.file).sort()).toEqual(['anh.png', 'rong.md']);
      const docker = await prisma.object.findFirst({ where: { userId: u.id, title: 'Docker' } });
      expect(docker!.body).not.toContain('tags');
      const k = await prisma.object.findFirst({ where: { userId: u.id, title: 'Kubernetes' } });
      expect(await prisma.objectRelation.count({ where: { fromObjectId: docker!.id, toObjectId: k!.id, auto: false } })).toBe(1);
      // Dòng «Hỏi :: Đáp» thành thẻ trong bộ cùng tên, cùng Không gian, nối với ghi chú (QD-66)
      expect(await prisma.flashcard.count({ where: { noteId: docker!.id } })).toBe(1);
      const deck = await prisma.object.findFirst({ where: { userId: u.id, type: 'DECK', title: 'Docker' } });
      expect(await prisma.objectRelation.count({ where: { fromObjectId: deck!.id, toObjectId: docker!.id } })).toBe(1);
      expect(await prisma.spaceObject.count({ where: { spaceId: s.id } })).toBe(3);
    });

    it('E-IM-02 tệp zip: lấy .md, bỏ đường dẫn không an toàn và tệp ẩn; zip hỏng / không chọn tệp → báo lỗi', async () => {
      const u = await api.newUser();
      const zip = new AdmZip();
      zip.addFile('notes/a.md', Buffer.from('# A\nnội dung'));
      zip.addFile('.obsidian/cfg.md', Buffer.from('# ẩn'));
      zip.addFile('../evil.md', Buffer.from('# Evil'));
      zip.addFile('anh.png', Buffer.from('bỏ'));
      const res = await api.up(u.token, '/import/markdown').attach('files', zip.toBuffer(), 'vault.zip').expect(201);
      // Chỉ đọc trong bộ nhớ, không ghi ra đĩa nên '../' không gây hại; thư viện zip còn tự chuẩn hoá tên. Tệp ẩn và tệp không phải .md / .txt bị bỏ.
      const titles = res.body.notes.map((n: { title: string }) => n.title).sort();
      expect(titles).toContain('A');
      expect(titles).not.toContain('ẩn');
      expect(res.body.created).toBe(titles.length);
      expect(await prisma.object.count({ where: { userId: u.id, title: 'ẩn' } })).toBe(0);
      const bad = await api.up(u.token, '/import/markdown').attach('files', Buffer.from('không phải zip'), 'x.zip').expect(201);
      expect(bad.body.skipped[0].reason).toBe('Không đọc được tệp zip');
      await api.up(u.token, '/import/markdown').expect(400);
      await api.up(u.token, '/import/markdown').field('spaceId', '11111111-1111-4111-8111-111111111111').attach('files', Buffer.from('# x'), 'x.md').expect(404);
    });

    it('E-IM-03 «bom zip» khai man kích thước: bị chặn ở 20 MB giải nén thật, máy chủ vẫn chạy (A-3, QD-98)', async () => {
      const u = await api.newUser();
      const zip = new AdmZip();
      zip.addFile('bom.md', Buffer.alloc(30 * 1024 * 1024, 0x61));
      const buf = zip.toBuffer();
      // Khai man kích thước giải nén = 10 byte ở tiêu đề cục bộ (vị trí +22) và mục lục trung tâm (+24)
      buf.writeUInt32LE(10, buf.indexOf(Buffer.from([0x50, 0x4b, 0x03, 0x04])) + 22);
      buf.writeUInt32LE(10, buf.indexOf(Buffer.from([0x50, 0x4b, 0x01, 0x02])) + 24);
      expect(buf.length).toBeLessThan(1024 * 1024);
      const res = await api.up(u.token, '/import/markdown').attach('files', buf, 'bom.zip').expect(400);
      expect(res.body.message).toContain('Giải nén vượt 20 MB');
      await api.up(u.token, '/import/markdown').attach('files', Buffer.from('# Vẫn chạy'), 'ok.md').expect(201);
    });

    it('E-IM-04 tệp .txt (QD-100): tải thẳng và nằm trong zip; tiêu đề theo tên tệp; đọc được UTF-16 của Notepad', async () => {
      const u = await api.newUser();
      const utf16 = Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from('Lưu kiểu Unicode của Notepad', 'utf16le')]);
      const res = await api
        .up(u.token, '/import/markdown')
        .attach('files', Buffer.from('Mua sách\nGọi thầy Cường'), 'việc cần nhớ.txt')
        .attach('files', utf16, 'notepad.txt')
        .attach('files', Buffer.from('x'), 'bao-cao.docx')
        .expect(201);
      expect(res.body.created).toBe(2);
      expect(res.body.skipped).toEqual([{ file: 'bao-cao.docx', reason: 'Chỉ nhận .md, .txt hoặc .zip' }]);
      const n = await prisma.object.findFirst({ where: { userId: u.id, title: 'việc cần nhớ' } });
      expect(n!.body).toBe('Mua sách\nGọi thầy Cường');
      expect((await prisma.object.findFirst({ where: { userId: u.id, title: 'notepad' } }))!.body).toBe('Lưu kiểu Unicode của Notepad');

      const zip = new AdmZip();
      zip.addFile('ghi-chu/so-tay.txt', Buffer.from('Trong zip'));
      zip.addFile('ghi-chu/a.md', Buffer.from('# Từ md'));
      const z = await api.up(u.token, '/import/markdown').attach('files', zip.toBuffer(), 'kho.zip').expect(201);
      expect(z.body.notes.map((x: { title: string }) => x.title).sort()).toEqual(['Từ md', 'so-tay']);
    });
  });

  describe('B3 — tệp đính kèm (đã bỏ, QD-45)', () => {
    it('E-AT-05 app không còn nhận tải tệp: các đường dẫn tệp đều không tồn tại', async () => {
      const u = await api.newUser();
      const o = await api.note(u.token, 'Không có tệp');
      await api.up(u.token, `/objects/${o.id}/attachments`).attach('file', Buffer.from('xin chào'), 'a.txt').expect(404);
      await api.get(u.token, `/objects/${o.id}/attachments`).expect(404);
    });
  });

  describe('B1 — trợ lý AI có duyệt (luồng chat SSE thống nhất)', () => {
    const parseSse = (raw: string) => {
      const events: { event: string; data: any }[] = [];
      for (const block of raw.split('\n\n')) {
        const lines = block.trim().split('\n');
        let ev = '';
        let data = '';
        for (const l of lines) {
          if (l.startsWith('event:')) ev = l.slice(6).trim();
          else if (l.startsWith('data:')) data += l.slice(5).trim();
        }
        if (ev && data) events.push({ event: ev, data: JSON.parse(data) });
      }
      return events;
    };

    it('E-AI-01 trạng thái, luồng chat SSE sinh bản nháp thẻ ôn hợp lệ; các endpoint cũ đã gỡ', async () => {
      const u = await api.newUser();
      const sp = await api.space(u.token, 'Docker Lab');
      const t = await api.doneTask(u.token, 'Viết Dockerfile');
      const st = (await api.get(u.token, '/ai/status').expect(200)).body;
      expect(st).toMatchObject({ enabled: true, provider: 'mock', remainingToday: 3 });
      // Các đường dẫn đơn lẻ cũ đã hợp nhất vào /ai/chat/stream
      await api.post(u.token, '/ai/lesson-draft', { objectId: t.id }).expect(404);
      await api.post(u.token, '/ai/cards', { noteId: t.id }).expect(404);
      await api.post(u.token, '/ai/weekly-summary', {}).expect(404);
      await api.post(u.token, '/ai/steps', { objectId: t.id }).expect(404);

      const n = await api.note(u.token, 'Docker', 'Image là khuôn.', sp.id);
      aiReply =
        'Mình gợi ý thẻ ôn tập:\n```orbit-draft\n{"kind":"cards","items":[{"front":"Image là gì?","back":"Khuôn chỉ đọc"},{"front":"hỏng :: dấu","back":"x"}]}\n```';
      const res = await api
        .post(u.token, '/ai/chat/stream', {
          scope: 'space',
          spaceId: sp.id,
          activeObjectId: n.id,
          messages: [{ role: 'user', content: 'Tạo thẻ ôn từ ghi chú Docker' }],
        })
        .expect(200);
      const done = parseSse(res.text).find((e) => e.event === 'done');
      expect(done?.data.draft).toEqual({
        kind: 'cards',
        items: [{ front: 'Image là gì?', back: 'Khuôn chỉ đọc' }],
      });
      expect(done?.data.remainingToday).toBe(2);
      expect((await api.get(u.token, '/ai/status').expect(200)).body.remainingToday).toBe(2);
    });

    it('E-AI-02 bản nháp sai JSON vẫn an toàn (draft=null); vượt lượt mỗi ngày → 429; cách ly Không gian người khác', async () => {
      const u = await api.newUser();
      const sp = await api.space(u.token, 'Riêng tư');
      aiReply = 'Trả lời kèm khối hỏng.\n```orbit-draft\n{không phải JSON\n```';
      const r1 = await api
        .post(u.token, '/ai/chat/stream', {
          scope: 'space',
          spaceId: sp.id,
          messages: [{ role: 'user', content: 'Tạo bản nháp' }],
        })
        .expect(200);
      const done1 = parseSse(r1.text).find((e) => e.event === 'done');
      expect(done1?.data.draft).toBeNull();
      expect(done1?.data.text).toContain('Trả lời kèm khối hỏng.');

      aiReply = 'Nhận xét tiến độ ổn định.';
      await api.post(u.token, '/ai/chat/stream', { scope: 'global', messages: [{ role: 'user', content: 'Lượt 2' }] }).expect(200);
      await api.post(u.token, '/ai/chat/stream', { scope: 'global', messages: [{ role: 'user', content: 'Lượt 3' }] }).expect(200);
      const lim = await api.post(u.token, '/ai/chat/stream', { scope: 'global', messages: [{ role: 'user', content: 'Lượt 4' }] }).expect(429);
      expect(lim.body.message).toContain('đã dùng hết 3 lượt AI hôm nay');

      // Người dùng khác không thể đọc Không gian của u (hoàn lượt và phát lỗi Không tìm thấy Không gian)
      const o = await api.newUser();
      const iso = await api
        .post(o.token, '/ai/chat/stream', {
          scope: 'space',
          spaceId: sp.id,
          messages: [{ role: 'user', content: 'Đọc giúp không gian này' }],
        })
        .expect(200);
      const errEv = parseSse(iso.text).find((e) => e.event === 'error');
      expect(errEv?.data.message).toBe('Không tìm thấy Không gian');
      expect((await api.get(o.token, '/ai/status').expect(200)).body.remainingToday).toBe(3);
    });

    it('E-AI-03 phạm vi Toàn hệ thống không gửi nội dung ghi chú riêng tư xuyên Không gian', async () => {
      const u = await api.newUser();
      const sp = await api.space(u.token, 'Nhật ký cá nhân');
      await api.note(u.token, 'Tiêu đề ghi chú riêng tư QWE-777', 'Nội dung bí mật XYZ-999', sp.id);
      aiReply = 'Tuần tốt.';
      await api
        .post(u.token, '/ai/chat/stream', {
          scope: 'global',
          messages: [{ role: 'user', content: 'Nhận xét tiến độ tuần này' }],
        })
        .expect(200);
      const sent = aiCalls[aiCalls.length - 1];
      expect(sent).not.toContain('QWE-777');
      expect(sent).not.toContain('XYZ-999');
      expect(sent).toContain('Thống kê tuần này');
    });

    it('E-AI-05 gợi ý các bước qua luồng chat: gửi tên việc & các bước đã có, chỉ trả bản nháp không tự lưu, cách ly activeObjectId người khác', async () => {
      const u = await api.newUser();
      const sp = await api.space(u.token, 'Báo cáo');
      const steps = [{ text: 'Gom số liệu', done: true }];
      const t = await api.create(u.token, { type: 'TASK', title: 'Viết báo cáo tuần', spaceId: sp.id, steps });
      aiReply =
        'Các bước tiếp theo:\n```orbit-draft\n{"kind":"steps","items":["1. Viết phần kết quả","Rà lỗi chính tả"]}\n```';
      const r = await api
        .post(u.token, '/ai/chat/stream', {
          scope: 'space',
          spaceId: sp.id,
          activeObjectId: t.id,
          messages: [{ role: 'user', content: 'Gợi ý các bước cho việc đang mở' }],
        })
        .expect(200);
      const done = parseSse(r.text).find((e) => e.event === 'done');
      expect(done?.data.draft).toEqual({
        kind: 'steps',
        items: ['Viết phần kết quả', 'Rà lỗi chính tả'],
        targetTaskId: t.id,
      });
      const sent = aiCalls[aiCalls.length - 1];
      expect(sent).toContain('Viết báo cáo tuần');
      expect(sent).toContain('Gom số liệu');
      // Chỉ trả bản nháp, không tự ý ghi đè CSDL
      expect((await api.get(u.token, `/objects/${t.id}`).expect(200)).body.steps).toEqual(steps);

      // Người khác truyền activeObjectId của u vào Không gian của họ: không rò rỉ dữ liệu & không gắn targetTaskId
      const o = await api.newUser();
      const oSp = await api.space(o.token, 'Của người khác');
      const rOther = await api
        .post(o.token, '/ai/chat/stream', {
          scope: 'space',
          spaceId: oSp.id,
          activeObjectId: t.id,
          messages: [{ role: 'user', content: 'Gợi ý các bước' }],
        })
        .expect(200);
      expect(aiCalls[aiCalls.length - 1]).not.toContain('Viết báo cáo tuần');
      const otherDone = parseSse(rOther.text).find((e) => e.event === 'done');
      expect(otherDone?.data.draft?.targetTaskId).toBeUndefined();
    });

    it('E-AI-04 chưa cấu hình AI → 503 và status.enabled=false', async () => {
      const mod = await Test.createTestingModule({ imports: [AppModule] }).overrideProvider(AI_PROVIDER).useValue(null).compile();
      const off = mod.createNestApplication();
      off.setGlobalPrefix('api/v1');
      off.useGlobalFilters(new AllExceptionsFilter());
      off.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
      await off.init();
      const a = makeApi(off);
      const u = await a.newUser();
      expect((await a.get(u.token, '/ai/status').expect(200)).body).toMatchObject({ enabled: false, remainingToday: 0 });
      const r = await a
        .post(u.token, '/ai/chat/stream', {
          scope: 'global',
          messages: [{ role: 'user', content: 'Xin chào' }],
        })
        .expect(503);
      expect(r.body.message).toBe('Trợ lý AI chưa được bật trên máy chủ');
      await off.close();
    });
  });

  describe('B2 — thông báo đẩy', () => {
    // web-push đã được mock nên không gọi mạng; địa chỉ phải thuộc dịch vụ đẩy đã biết (plan/11 A12)
    const sub = (n: string) => ({ endpoint: `https://fcm.googleapis.com/fcm/send/${n}`, keys: { p256dh: 'p256dh-key', auth: 'auth-key' } });
    const send = webpush.sendNotification as jest.Mock;

    it('E-PS-01 đăng ký, gửi thử, huỷ; địa chỉ không https bị từ chối', async () => {
      const u = await api.newUser();
      expect((await api.get(u.token, '/push/public-key').expect(200)).body.publicKey).toBe('BPublicKeyForTests');
      await api.post(u.token, '/push/subscriptions', { endpoint: 'http://x.com/a', keys: { p256dh: 'a', auth: 'b' } }).expect(400);
      await api.post(u.token, '/push/subscriptions', { endpoint: 'https://10.0.0.5/x', keys: { p256dh: 'a', auth: 'b' } }).expect(400);
      await api.post(u.token, '/push/subscriptions', sub('a1')).expect(201);
      send.mockResolvedValue({});
      const t = (await api.post(u.token, '/push/test').expect(200)).body;
      expect(t).toEqual({ sent: 1, configured: true });
      expect(JSON.parse(send.mock.calls[send.mock.calls.length - 1][1]).title).toBe('Orbit');
      await api.http.delete('/api/v1/push/subscriptions').set(api.auth(u.token)).send({ endpoint: sub('a1').endpoint }).expect(200);
      expect((await api.get(u.token, '/push/subscriptions/count').expect(200)).body.count).toBe(0);
    });

    it('E-PS-02 thiết bị hết hạn (410) bị xoá; lỗi thường tăng bộ đếm; thông báo mới được đẩy; cách ly', async () => {
      const u = await api.newUser();
      const other = await api.newUser();
      await api.post(u.token, '/push/subscriptions', sub('gone')).expect(201);
      send.mockRejectedValueOnce({ statusCode: 410 });
      expect((await api.post(u.token, '/push/test').expect(200)).body.sent).toBe(0);
      expect(await prisma.pushSubscription.count({ where: { userId: u.id } })).toBe(0);

      await api.post(u.token, '/push/subscriptions', sub('flaky')).expect(201);
      send.mockRejectedValueOnce({ statusCode: 500 });
      await api.post(u.token, '/push/test').expect(200);
      expect((await prisma.pushSubscription.findFirst({ where: { userId: u.id } }))!.failCount).toBe(1);

      send.mockReset();
      send.mockResolvedValue({});
      await api.create(u.token, { type: 'TASK', title: 'Sắp hạn', dueDate: new Date(Date.now() + H).toISOString() });
      await app.get(NotificationsService).scanAndCreate(new Date());
      await new Promise((r) => setTimeout(r, 300));
      const payloads = send.mock.calls.map((c) => JSON.parse(c[1]));
      expect(payloads.some((p) => p.title === 'Sắp đến hạn')).toBe(true);
      // người dùng khác không có thiết bị: không nhận gì
      expect((await api.post(other.token, '/push/test').expect(200)).body.sent).toBe(0);
    });
  });

  describe('C1-lite — chia sẻ chỉ xem', () => {
    it('E-SH-01 tạo liên kết, xem công khai (không có bài học còn sót từ bản cũ/thẻ ôn/mục trong rác), thay liên kết thu hồi cái cũ, thu hồi', async () => {
      const u = await api.newUser();
      const s = await api.space(u.token, 'Công khai');
      const note = await api.note(u.token, 'Ghi chú công khai', 'Nội dung chung\n\n## Bài học thực hành\n\nBài học riêng tư', s.id);
      const t = await api.create(u.token, { type: 'TASK', title: 'Việc chung', spaceId: s.id, status: 'DONE' });
      const bin = await api.note(u.token, 'Trong rác', 'x', s.id);
      await api.patch(u.token, `/objects/${bin.id}/lifecycle`, { action: 'TRASH' }).expect(200);

      expect((await api.get(u.token, `/spaces/${s.id}/share-link`).expect(200)).body.shared).toBe(false);
      const link = (await api.post(u.token, `/spaces/${s.id}/share-link`).expect(201)).body;
      expect(link.url).toContain(`/shared/${link.token}`);
      const row = await prisma.spaceShareLink.findFirst({ where: { spaceId: s.id } });
      expect(row!.tokenHash).not.toBe(link.token); // chỉ lưu băm

      const view = (await api.http.get(`/api/v1/shared/${link.token}`).expect(200)).body; // không cần đăng nhập
      expect(view.space.name).toBe('Công khai');
      expect(view.objects.map((o: { title: string }) => o.title).sort()).toEqual(['Ghi chú công khai', 'Việc chung']);
      const text = JSON.stringify(view);
      expect(text).not.toContain('Trong rác');
      expect(text).not.toContain(u.email);
      expect(text).not.toContain('Bài học riêng tư');
      expect(text).not.toContain('Bài học thực hành');
      expect(text).toContain('Nội dung chung');
      expect(view.objects.every((o: Record<string, unknown>) => !('userId' in o))).toBe(true);

      const link2 = (await api.post(u.token, `/spaces/${s.id}/share-link`).expect(201)).body;
      await api.http.get(`/api/v1/shared/${link.token}`).expect(404); // liên kết cũ đã bị thu hồi
      await api.http.get(`/api/v1/shared/${link2.token}`).expect(200);
      await api.http.delete(`/api/v1/spaces/${s.id}/share-link`).set(api.auth(u.token)).expect(200);
      await api.http.get(`/api/v1/shared/${link2.token}`).expect(404);
      await api.http.get('/api/v1/shared/khong-ton-tai').expect(404);
    });

    it('E-SH-02 người khác không tạo/xem trạng thái/thu hồi liên kết của mình', async () => {
      const a = await api.newUser();
      const b = await api.newUser();
      const s = await api.space(a.token, 'Của A');
      await api.post(b.token, `/spaces/${s.id}/share-link`).expect(404);
      await api.get(b.token, `/spaces/${s.id}/share-link`).expect(404);
      await api.http.delete(`/api/v1/spaces/${s.id}/share-link`).set(api.auth(b.token)).expect(404);
      await api.http.post(`/api/v1/spaces/${s.id}/share-link`).expect(401);
    });

    it('E-SH-03 cờ isPublic theo liên kết; Không gian vào Thùng rác thì liên kết thôi mở được, khôi phục thì mở lại', async () => {
      const u = await api.newUser();
      const s = await api.space(u.token, 'Sẽ xoá');
      const isPublic = async () => (await api.get(u.token, '/spaces').expect(200)).body.find((x: { id: string }) => x.id === s.id).isPublic;
      expect(await isPublic()).toBe(false);
      const link = (await api.post(u.token, `/spaces/${s.id}/share-link`).expect(201)).body;
      expect(await isPublic()).toBe(true);
      expect((await api.get(u.token, `/spaces/${s.id}`).expect(200)).body.isPublic).toBe(true);
      await api.http.get(`/api/v1/shared/${link.token}`).expect(200);
      await api.http.delete(`/api/v1/spaces/${s.id}`).set(api.auth(u.token)).expect(200);
      await api.http.get(`/api/v1/shared/${link.token}`).expect(404);
      await api.post(u.token, `/spaces/${s.id}/restore`).expect(200);
      await api.http.get(`/api/v1/shared/${link.token}`).expect(200);
      await api.http.delete(`/api/v1/spaces/${s.id}/share-link`).set(api.auth(u.token)).expect(200);
      expect(await isPublic()).toBe(false);
    });
  });
});
