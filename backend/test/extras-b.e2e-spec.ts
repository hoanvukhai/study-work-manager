import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import * as fs from 'fs';
import * as path from 'path';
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

const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64, 1)]);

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
      .useValue({ name: 'mock', complete: async (_s: string, u: string) => (aiCalls.push(u), aiReply) })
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
    it('E-PB-01 gợi ý khung giờ cho việc có ước lượng, nhận thì tạo sự kiện; gợi ý lại không trùng', async () => {
      const u = await api.newUser();
      const s = await api.space(u.token, 'Đồ án');
      const a = await api.create(u.token, { type: 'TASK', title: 'Viết chương 2', estimatedMinutes: 90, dueDate: new Date(Date.now() + 2 * D).toISOString(), spaceId: s.id });
      await api.create(u.token, { type: 'TASK', title: 'Không ước lượng' });
      const blocker = await api.create(u.token, { type: 'TASK', title: 'Chặn', estimatedMinutes: 30 });
      const blocked = await api.create(u.token, { type: 'TASK', title: 'Bị chặn', estimatedMinutes: 30 });
      await api.post(u.token, '/relations', { fromObjectId: blocked.id, toObjectId: blocker.id, relationType: 'DEPENDS_ON' }).expect(201);

      const sug = (await api.get(u.token, '/planning/schedule-suggestions?days=7').expect(200)).body;
      const titles = sug.blocks.map((b: { title: string }) => b.title);
      expect(titles).toContain('Viết chương 2');
      expect(titles).toContain('Chặn');
      expect(titles).not.toContain('Bị chặn'); // đang chờ việc khác
      expect(titles).not.toContain('Không ước lượng');
      const mine = sug.blocks.filter((b: { taskId: string }) => b.taskId === a.id);
      expect(new Date(mine[0].end).getTime()).toBeLessThanOrEqual(new Date(a.dueDate).getTime());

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
      await api.patch(on.token, '/notifications/settings', { emailDigest: true }).expect(200);
      for (const u of [on, off]) await api.create(u.token, { type: 'TASK', title: 'Hôm nay', dueDate: new Date().toISOString() });
      mail.send.mockClear();
      const now = new Date();
      await notifications.sendDailyDigest(now);
      await notifications.sendDailyDigest(now);
      const to = mail.send.mock.calls.map((c) => c[0].to);
      expect(to.filter((x) => x === on.email)).toHaveLength(1);
      expect(to).not.toContain(off.email);
      const msg = mail.send.mock.calls.find((c) => c[0].to === on.email)![0];
      expect(msg.subject).toContain('Orbit');
      expect(msg.text).toContain('Muốn tắt email này');
      const st = (await api.get(on.token, '/notifications/settings').expect(200)).body;
      expect(st).toMatchObject({ emailDigest: true, emailWeekly: false });
    });
  });

  describe('B7 — nhập Markdown / Obsidian', () => {
    it('E-IM-01 nhiều tệp .md: tiêu đề từ H1, front-matter bị bỏ, [[ ]] nối với nhau, thẻ ôn tạo ra, tệp lạ bị bỏ qua', async () => {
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
      expect(docker!.description).not.toContain('tags');
      const k = await prisma.object.findFirst({ where: { userId: u.id, title: 'Kubernetes' } });
      expect(await prisma.objectRelation.count({ where: { fromObjectId: docker!.id, toObjectId: k!.id, auto: true } })).toBe(1);
      expect(await prisma.flashcard.count({ where: { objectId: docker!.id } })).toBe(1);
      expect(await prisma.spaceObject.count({ where: { spaceId: s.id } })).toBe(2);
    });

    it('E-IM-02 tệp zip: lấy .md, bỏ đường dẫn không an toàn và tệp ẩn; zip hỏng / không chọn tệp → báo lỗi', async () => {
      const u = await api.newUser();
      const zip = new AdmZip();
      zip.addFile('notes/a.md', Buffer.from('# A\nnội dung'));
      zip.addFile('.obsidian/cfg.md', Buffer.from('# ẩn'));
      zip.addFile('../evil.md', Buffer.from('# Evil'));
      zip.addFile('readme.txt', Buffer.from('bỏ'));
      const res = await api.up(u.token, '/import/markdown').attach('files', zip.toBuffer(), 'vault.zip').expect(201);
      // Chỉ đọc trong bộ nhớ, không ghi ra đĩa nên '../' không gây hại; thư viện zip còn tự chuẩn hoá tên. Tệp ẩn và .txt phải bị bỏ.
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
  });

  describe('B3 — tệp đính kèm', () => {
    it('E-AT-01 tải lên, liệt kê, tải về đúng nội dung, xem ảnh có CSP sandbox, xoá', async () => {
      const u = await api.newUser();
      const o = await api.note(u.token, 'Có tệp');
      const up = (await api.up(u.token, `/objects/${o.id}/attachments`).attach('file', PNG, 'sơ đồ.png').expect(201)).body;
      expect(up).toMatchObject({ fileName: 'sơ đồ.png', mime: 'image/png', sizeBytes: PNG.length, inline: true });
      const list = (await api.get(u.token, `/objects/${o.id}/attachments`).expect(200)).body;
      expect(list).toHaveLength(1);
      const dl = await api.get(u.token, `/attachments/${up.id}/download`).buffer(true).parse((res, cb) => { const c: Buffer[] = []; res.on('data', (d: Buffer) => c.push(d)); res.on('end', () => cb(null, Buffer.concat(c))); }).expect(200);
      expect(Buffer.compare(dl.body as Buffer, PNG)).toBe(0);
      expect(dl.headers['content-disposition']).toContain("filename*=UTF-8''s%C6%A1");
      const view = await api.get(u.token, `/attachments/${up.id}/view`).expect(200);
      expect(view.headers['content-security-policy']).toBe('sandbox');
      expect(view.headers['x-content-type-options']).toBe('nosniff');
      await api.http.delete(`/api/v1/attachments/${up.id}`).set(api.auth(u.token)).expect(200);
      expect((await api.get(u.token, `/objects/${o.id}/attachments`).expect(200)).body).toHaveLength(0);
    });

    it('E-AT-02 từ chối: sai loại, đổi đuôi, rỗng; chỉ ảnh/pdf mới xem inline', async () => {
      const u = await api.newUser();
      const o = await api.note(u.token, 'Thử');
      let r = await api.up(u.token, `/objects/${o.id}/attachments`).attach('file', Buffer.from('MZ'), 'virus.exe').expect(400);
      expect(r.body.message).toBe('Loại tệp không được hỗ trợ');
      r = await api.up(u.token, `/objects/${o.id}/attachments`).attach('file', Buffer.from('<script>1</script>'), 'a.png').expect(400);
      expect(r.body.message).toBe('Nội dung tệp không khớp với phần mở rộng');
      await api.post(u.token, `/objects/${o.id}/attachments`).expect(400);
      const txt = (await api.up(u.token, `/objects/${o.id}/attachments`).attach('file', Buffer.from('xin chào'), 'a.txt').expect(201)).body;
      await api.get(u.token, `/attachments/${txt.id}/view`).expect(400);
    });

    it('E-AT-03 cách ly + giới hạn số tệp mỗi mục; mục trong Thùng rác không nhận tệp', async () => {
      const a = await api.newUser();
      const b = await api.newUser();
      const o = await api.note(a.token, 'Của A');
      const f = (await api.up(a.token, `/objects/${o.id}/attachments`).attach('file', PNG, 'x.png').expect(201)).body;
      await api.get(b.token, `/objects/${o.id}/attachments`).expect(404);
      await api.get(b.token, `/attachments/${f.id}/download`).expect(404);
      await api.http.delete(`/api/v1/attachments/${f.id}`).set(api.auth(b.token)).expect(404);
      await api.up(b.token, `/objects/${o.id}/attachments`).attach('file', PNG, 'y.png').expect(404);
      for (let i = 0; i < 19; i++) await api.up(a.token, `/objects/${o.id}/attachments`).attach('file', PNG, `n${i}.png`).expect(201);
      const r = await api.up(a.token, `/objects/${o.id}/attachments`).attach('file', PNG, 'qua.png').expect(400);
      expect(r.body.message).toBe('Mỗi mục tối đa 20 tệp');
      const t = await api.note(a.token, 'Sẽ vào rác');
      await api.patch(a.token, `/objects/${t.id}/lifecycle`, { action: 'TRASH' }).expect(200);
      await api.up(a.token, `/objects/${t.id}/attachments`).attach('file', PNG, 'z.png').expect(400);
    });

    it('E-AT-04 xoá vĩnh viễn mục thì tệp trên đĩa cũng bị xoá', async () => {
      const u = await api.newUser();
      const o = await api.note(u.token, 'Sẽ xoá');
      const f = (await api.up(u.token, `/objects/${o.id}/attachments`).attach('file', PNG, 'x.png').expect(201)).body;
      const row = await prisma.attachment.findUnique({ where: { id: f.id } });
      const abs = path.join(process.env.UPLOAD_DIR as string, row!.storageKey);
      expect(fs.existsSync(abs)).toBe(true);
      expect(row!.storageKey).not.toContain('x.png'); // không dùng tên gốc trên đĩa
      await api.patch(u.token, `/objects/${o.id}/lifecycle`, { action: 'TRASH' }).expect(200);
      await api.http.delete(`/api/v1/objects/${o.id}`).set(api.auth(u.token)).expect(200);
      expect(fs.existsSync(abs)).toBe(false);
      expect(await prisma.attachment.count({ where: { id: f.id } })).toBe(0);
    });
  });

  describe('B1 — trợ lý AI có duyệt', () => {
    it('E-AI-01 trạng thái và thẻ ôn hợp lệ; bản nháp bài học đã gỡ', async () => {
      const u = await api.newUser();
      aiReply = 'Alpine nhẹ hơn.\nVì sao dùng alpine? :: Image nhỏ.';
      const t = await api.doneTask(u.token, 'Viết Dockerfile', { description: 'ghi chép lúc làm' });
      const st = (await api.get(u.token, '/ai/status').expect(200)).body;
      expect(st).toMatchObject({ enabled: true, provider: 'mock', remainingToday: 3 });
      await api.post(u.token, '/ai/lesson-draft', { objectId: t.id }).expect(404); // tính năng bản nháp bài học đã gỡ

      const n = await api.note(u.token, 'Docker', 'Image là khuôn.');
      aiReply = '```json\n[{"front":"Image là gì?","back":"Khuôn chỉ đọc"},{"front":"hỏng :: dấu","back":"x"}]\n```';
      const c = (await api.post(u.token, '/ai/cards', { noteId: n.id }).expect(200)).body;
      expect(c.cards).toEqual([{ front: 'Image là gì?', back: 'Khuôn chỉ đọc' }]);
      expect((await api.get(u.token, '/ai/status').expect(200)).body.remainingToday).toBe(2);
    });

    it('E-AI-02 trả lời sai định dạng → 502; vượt lượt mỗi ngày → 429; cách ly → 404', async () => {
      const u = await api.newUser();
      const n = await api.note(u.token, 'Ghi chú', 'x');
      aiReply = 'không phải JSON';
      const r = await api.post(u.token, '/ai/cards', { noteId: n.id }).expect(502);
      expect(r.body.message).toBe('AI trả lời không hợp lệ, hãy thử lại');
      await api.post(u.token, '/ai/weekly-summary', {}).expect(200);
      await api.post(u.token, '/ai/weekly-summary', {}).expect(200);
      const lim = await api.post(u.token, '/ai/weekly-summary', {}).expect(429);
      expect(lim.body.message).toBe('Hết lượt AI hôm nay (3 lượt)');
      const o = await api.newUser();
      await api.post(o.token, '/ai/cards', { noteId: n.id }).expect(404);
    });

    it('E-AI-03 bản tóm tắt tuần chỉ gửi số liệu, không gửi tiêu đề/nội dung', async () => {
      const u = await api.newUser();
      await api.doneTask(u.token, 'Tiêu đề rất riêng tư QWE-777');
      aiReply = 'Tuần tốt.';
      await api.post(u.token, '/ai/weekly-summary', {}).expect(200);
      expect(aiCalls[aiCalls.length - 1]).not.toContain('QWE-777');
      expect(aiCalls[aiCalls.length - 1]).toContain('viecXong');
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
      const r = await a.post(u.token, '/ai/weekly-summary', {}).expect(503);
      expect(r.body.message).toBe('Chưa cấu hình AI');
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
