import { INestApplication } from '@nestjs/common';
import { PrismaService } from '../src/prisma/prisma.service';
import { createApp, makeApi } from './helpers';

describe('Bỏ mô tả (QD-76): nội dung chỉ của Ghi chú, các bước chỉ của Việc (e2e)', () => {
  let app: INestApplication;
  let api: ReturnType<typeof makeApi>;
  let prisma: PrismaService;

  beforeAll(async () => {
    app = await createApp();
    api = makeApi(app);
    prisma = app.get(PrismaService);
  });
  afterAll(async () => {
    await app.close();
  });

  it('E-BD-01 Việc lưu các bước: làm sạch chữ, bỏ bước rỗng, sửa và tick được; quá 100 bước → 400', async () => {
    const u = await api.newUser();
    const t = await api.create(u.token, { type: 'TASK', title: 'Viết báo cáo', steps: [{ text: '  Gom   số liệu ', done: false }, { text: ' ', done: false }, { text: 'Viết', done: true }] });
    expect(t.steps).toEqual([{ text: 'Gom số liệu', done: false }, { text: 'Viết', done: true }]);
    expect(t.body).toBeNull();
    const up = (await api.patch(u.token, `/objects/${t.id}`, { steps: [{ text: 'Gom số liệu', done: true }, { text: 'Viết', done: true }] }).expect(200)).body;
    expect(up.steps.map((s: { done: boolean }) => s.done)).toEqual([true, true]);
    // Sửa tên việc không đụng tới các bước
    await api.patch(u.token, `/objects/${t.id}`, { title: 'Viết báo cáo tuần' }).expect(200);
    expect((await api.get(u.token, `/objects/${t.id}`).expect(200)).body.steps).toHaveLength(2);
    // Xoá hết bước
    expect((await api.patch(u.token, `/objects/${t.id}`, { steps: [] }).expect(200)).body.steps).toEqual([]);
    const many = Array.from({ length: 101 }, (_, i) => ({ text: `b${i}`, done: false }));
    await api.post(u.token, '/objects', { type: 'TASK', title: 'Quá nhiều', steps: many }).expect(400);
    await api.post(u.token, '/objects', { type: 'TASK', title: 'Sai dạng', steps: [{ text: 'a' }] }).expect(400);
  });

  it('E-BD-02 nội dung chỉ của Ghi chú; các bước chỉ của Việc thường; trường «description» không còn (400)', async () => {
    const u = await api.newUser();
    const start = new Date(Date.now() + 86400000).toISOString();
    await api.post(u.token, '/objects', { type: 'TASK', title: 'A', body: 'chữ' }).expect(400);
    await api.post(u.token, '/objects', { type: 'EVENT', title: 'B', startAt: start, body: 'chữ' }).expect(400);
    await api.post(u.token, '/objects', { type: 'DECK', title: 'C', body: 'chữ' }).expect(400);
    await api.post(u.token, '/objects', { type: 'NOTE', title: 'D', steps: [{ text: 'a', done: false }] }).expect(400);
    await api.post(u.token, '/objects', { type: 'TASK', kind: 'MILESTONE', title: 'Mốc', steps: [{ text: 'a', done: false }] }).expect(400);
    await api.post(u.token, '/objects', { type: 'TASK', title: 'E', description: 'cũ' }).expect(400);
    await api.post(u.token, '/spaces', { name: 'KG', description: 'cũ' }).expect(400);
    // Chữ rỗng / danh sách rỗng cho loại khác thì bỏ qua
    const ev = await api.create(u.token, { type: 'EVENT', title: 'Họp', startAt: start, body: '', steps: [] });
    expect(ev.body).toBeNull();
    expect(ev.steps).toEqual([]);
    const note = await api.note(u.token, 'Ghi chú', '  # Tiêu đề\nNội dung  ');
    expect(note.body).toBe('# Tiêu đề\nNội dung');
    expect(note.steps).toEqual([]);
    await api.patch(u.token, `/objects/${note.id}`, { body: 'Đổi nội dung' }).expect(200);
    await api.patch(u.token, `/objects/${note.id}`, { steps: [{ text: 'a', done: false }] }).expect(400);
    const t = await api.create(u.token, { type: 'TASK', title: 'Việc' });
    await api.patch(u.token, `/objects/${t.id}`, { body: 'không được' }).expect(400);
    await api.patch(u.token, `/objects/${t.id}`, { description: 'cũ' }).expect(400);
    await api.patch(u.token, `/objects/${t.id}`, { kind: 'MILESTONE', steps: [{ text: 'a', done: false }] }).expect(400);
  });

  it('E-BD-03 việc thành Mốc thì không còn các bước', async () => {
    const u = await api.newUser();
    const t = await api.create(u.token, { type: 'TASK', title: 'Sẽ thành mốc', steps: [{ text: 'a', done: false }] });
    const m = (await api.patch(u.token, `/objects/${t.id}`, { kind: 'MILESTONE' }).expect(200)).body;
    expect(m.kind).toBe('MILESTONE');
    expect(m.steps).toEqual([]);
  });

  it('E-BD-04 tìm kiếm ?search= theo tên và nội dung ghi chú, không theo các bước', async () => {
    const u = await api.newUser();
    await api.note(u.token, 'Ghi chú một', 'có từ khoá kỳlạ trong nội dung');
    await api.create(u.token, { type: 'TASK', title: 'Việc một', steps: [{ text: 'bước kỳlạ', done: false }] });
    const found = (await api.get(u.token, '/objects?search=k%E1%BB%B3l%E1%BA%A1').expect(200)).body as { title: string }[];
    expect(found.map((o) => o.title)).toEqual(['Ghi chú một']);
  });

  it('E-BD-05 tạo bản sao: ghi chú chép nội dung, việc chép các bước đã bỏ tick, sự kiện không có gì để chép', async () => {
    const u = await api.newUser();
    const n = await api.note(u.token, 'Ghi chú gốc', 'Nội dung\n- [x] đã làm');
    const nc = (await api.post(u.token, `/objects/${n.id}/copy`).expect(201)).body;
    expect(nc.body).toBe('Nội dung\n- [ ] đã làm');
    const t = await api.create(u.token, { type: 'TASK', title: 'Việc gốc', steps: [{ text: 'a', done: true }] });
    const tc = (await api.post(u.token, `/objects/${t.id}/copy`).expect(201)).body;
    expect(tc.steps).toEqual([{ text: 'a', done: false }]);
    expect(tc.body).toBeNull();
  });

  it('E-BD-06 CSDL tự chặn: nội dung ở loại khác Ghi chú, các bước ở loại khác Việc', async () => {
    const u = await api.newUser();
    const owner = u.id;
    await expect(prisma.object.create({ data: { userId: owner, type: 'DECK', title: 'x', body: 'không được' } })).rejects.toThrow();
    await expect(prisma.object.create({ data: { userId: owner, type: 'NOTE', title: 'x', steps: [{ text: 'a', done: false }] } })).rejects.toThrow();
    await expect(prisma.object.create({ data: { userId: owner, type: 'NOTE', title: 'ok', body: 'được' } })).resolves.toBeTruthy();
    await expect(prisma.object.create({ data: { userId: owner, type: 'TASK', title: 'ok', steps: [{ text: 'a', done: true }] } })).resolves.toBeTruthy();
  });
});
