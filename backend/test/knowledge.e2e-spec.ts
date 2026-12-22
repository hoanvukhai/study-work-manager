import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { AllExceptionsFilter } from '../src/common/filters/http-exception.filter';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Trụ Tri thức (e2e) — liên kết tự đặt, backlink, bản đồ', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let http: ReturnType<typeof request>;
  let token: string;
  let tokenOther: string;

  const auth = (t: string) => ({ Authorization: `Bearer ${t}` });

  async function register(email: string) {
    return (
      await http.post('/api/v1/auth/register').send({ email, password: 'Password123!', fullName: 'Người Ghi Chú' }).expect(201)
    ).body.accessToken as string;
  }

  async function create(body: Record<string, unknown>, t = token) {
    return (await http.post('/api/v1/objects').set(auth(t)).send(body).expect(201)).body;
  }

  const relationsOf = async (id: string, t = token) =>
    (await http.get(`/api/v1/relations/object/${id}`).set(auth(t)).expect(200)).body;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalFilters(new AllExceptionsFilter());
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));
    await app.init();
    prisma = app.get(PrismaService);
    http = request(app.getHttpServer());
    token = await register('know1@test.local');
    tokenOther = await register('know2@test.local');
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Liên kết do người dùng tự đặt (QD-53)', () => {
    it('nhắc [[Tiêu đề]] khi tạo hay sửa nội dung không còn tự tạo liên kết; liên kết tạo tay vẫn giữ khi sửa nội dung', async () => {
      const target = await create({ type: 'NOTE', title: 'Lý thuyết JWT' });
      const src = await create({ type: 'NOTE', title: 'Nguồn', body: 'Đọc [[lý thuyết jwt]] trước' });
      expect((await relationsOf(src.id)).outgoing).toHaveLength(0);
      await http.patch(`/api/v1/objects/${src.id}`).set(auth(token)).send({ body: 'Vẫn nhắc [[Lý thuyết JWT]]' }).expect(200);
      expect((await relationsOf(src.id)).outgoing).toHaveLength(0);

      await http
        .post('/api/v1/relations')
        .set(auth(token))
        .send({ fromObjectId: src.id, toObjectId: target.id, relationType: 'RELATES_TO' })
        .expect(201);
      await http.patch(`/api/v1/objects/${src.id}`).set(auth(token)).send({ body: 'Hết nhắc' }).expect(200);
      const rel = (await relationsOf(src.id)).outgoing;
      expect(rel).toHaveLength(1);
      expect(rel[0].auto).toBe(false);
      // backlink: ghi chú được nối thấy liên kết đi vào
      expect((await relationsOf(target.id)).incoming.map((r: { fromObjectId: string }) => r.fromObjectId)).toEqual([src.id]);
    });
  });

  describe('Ghi chú là trung tâm (QD-102)', () => {
    it('việc, sự kiện chỉ nối với ghi chú; khối giờ vẫn nối được với đúng việc của nó', async () => {
      const start = new Date(Date.now() + 86400000).toISOString();
      const a = await create({ type: 'TASK', title: 'Việc A' });
      const b = await create({ type: 'TASK', title: 'Việc B' });
      const ev = await create({ type: 'EVENT', title: 'Họp nhóm', startAt: start });
      const n = await create({ type: 'NOTE', title: 'Ghi chú gom hai việc' });
      const link = (from: string, to: string) =>
        http.post('/api/v1/relations').set(auth(token)).send({ fromObjectId: from, toObjectId: to, relationType: 'RELATES_TO' });
      const r = await link(a.id, b.id).expect(400);
      expect(String(r.body.message)).toContain('chỉ nối với ghi chú');
      await link(a.id, ev.id).expect(400);
      await link(ev.id, b.id).expect(400);
      await link(a.id, n.id).expect(201);
      await link(n.id, b.id).expect(201);
      await link(ev.id, n.id).expect(201);
      const block = await create({ type: 'EVENT', title: '⏱ Việc A', startAt: start, metadata: { blockFor: a.id } });
      await link(block.id, a.id).expect(201);
      await link(block.id, b.id).expect(400);
    });
  });

  describe('Bản đồ tri thức GET /knowledge/graph', () => {
    it('trả các mục đang hoạt động và liên kết giữa chúng; không có mục Thùng rác', async () => {
      const a = await create({ type: 'TASK', title: 'G-Task' });
      const b = await create({ type: 'NOTE', title: 'G-Note' });
      const gone = await create({ type: 'NOTE', title: 'G-Gone' });
      await http.post('/api/v1/relations').set(auth(token)).send({ fromObjectId: a.id, toObjectId: b.id, relationType: 'RELATES_TO' }).expect(201);
      await http.post('/api/v1/relations').set(auth(token)).send({ fromObjectId: a.id, toObjectId: gone.id, relationType: 'RELATES_TO' }).expect(201);
      await http.patch(`/api/v1/objects/${gone.id}/lifecycle`).set(auth(token)).send({ action: 'TRASH' }).expect(200);

      const g = (await http.get('/api/v1/knowledge/graph').set(auth(token)).expect(200)).body;
      const ids = g.nodes.map((n: { id: string }) => n.id);
      expect(ids).toEqual(expect.arrayContaining([a.id, b.id]));
      expect(ids).not.toContain(gone.id);
      expect(g.edges.some((e: { from: string; to: string }) => e.from === a.id && e.to === b.id)).toBe(true);
      // cạnh dẫn tới mục đã bỏ khỏi đồ thị không được xuất hiện
      expect(g.edges.every((e: { from: string; to: string }) => ids.includes(e.from) && ids.includes(e.to))).toBe(true);
      expect(g.truncated).toBe(false);
    });

    it('QD-54 chỉ ghi chú (types=NOTE): mọi ghi chú, kể cả chưa liên kết; chỉ cạnh giữa hai ghi chú; loại sai → 400', async () => {
      const space = (await http.post('/api/v1/spaces').set(auth(token)).send({ name: 'Bản đồ ghi chú' }).expect(201)).body.id;
      const n1 = await create({ type: 'NOTE', title: 'N1', spaceId: space });
      const n2 = await create({ type: 'NOTE', title: 'N2', spaceId: space });
      const lone = await create({ type: 'NOTE', title: 'N lẻ', spaceId: space });
      const t = await create({ type: 'TASK', title: 'Việc', spaceId: space });
      await http.post('/api/v1/relations').set(auth(token)).send({ fromObjectId: n1.id, toObjectId: n2.id, relationType: 'RELATES_TO' }).expect(201);
      await http.post('/api/v1/relations').set(auth(token)).send({ fromObjectId: t.id, toObjectId: n1.id, relationType: 'RELATES_TO' }).expect(201);
      const g = (await http.get(`/api/v1/knowledge/graph?spaceId=${space}&types=NOTE`).set(auth(token)).expect(200)).body;
      expect(g.nodes.map((n: { id: string }) => n.id).sort()).toEqual([n1.id, n2.id, lone.id].sort());
      expect(g.edges).toHaveLength(1);
      expect(g.edges[0]).toMatchObject({ from: n1.id, to: n2.id });
      await http.get('/api/v1/knowledge/graph?types=ABC').set(auth(token)).expect(400);
      await http.get('/api/v1/knowledge/graph?types=NOTE,ABC').set(auth(token)).expect(400);
    });

    it('QD-58 khu Bản đồ (types=NOTE,TASK): ghi chú và việc, kể cả chưa nối; không có việc đã huỷ, sự kiện', async () => {
      const space = (await http.post('/api/v1/spaces').set(auth(token)).send({ name: 'Bản đồ chung' }).expect(201)).body.id;
      const n = await create({ type: 'NOTE', title: 'Dàn ý chương 2', spaceId: space });
      const t = await create({ type: 'TASK', title: 'Viết chương 2', spaceId: space });
      const done = await create({ type: 'TASK', title: 'Việc đã xong', spaceId: space, status: 'DONE' });
      const lone = await create({ type: 'TASK', title: 'Việc lẻ', spaceId: space });
      await create({ type: 'TASK', title: 'Việc đã huỷ', spaceId: space, status: 'CANCELLED' });
      await create({ type: 'EVENT', title: 'Họp nhóm', spaceId: space, startAt: new Date(Date.now() + 86400000).toISOString() });
      await http.post('/api/v1/relations').set(auth(token)).send({ fromObjectId: n.id, toObjectId: t.id, relationType: 'RELATES_TO' }).expect(201);

      const g = (await http.get(`/api/v1/knowledge/graph?spaceId=${space}&types=NOTE,TASK`).set(auth(token)).expect(200)).body;
      expect(g.nodes.map((x: { id: string }) => x.id).sort()).toEqual([n.id, t.id, done.id, lone.id].sort());
      expect(g.nodes.find((x: { id: string }) => x.id === done.id)).toMatchObject({ type: 'TASK', status: 'DONE' });
      expect(g.edges).toHaveLength(1);
      expect(g.edges[0]).toMatchObject({ from: n.id, to: t.id, relationType: 'RELATES_TO' });
    });

    it('lọc theo Space', async () => {
      const space = (await http.post('/api/v1/spaces').set(auth(token)).send({ name: 'Graph Space' }).expect(201)).body.id;
      const inside = await create({ type: 'NOTE', title: 'Trong Space', spaceId: space });
      const outside = await create({ type: 'NOTE', title: 'Ngoài Space' });
      const g = (await http.get(`/api/v1/knowledge/graph?spaceId=${space}`).set(auth(token)).expect(200)).body;
      const ids = g.nodes.map((n: { id: string }) => n.id);
      expect(ids).toContain(inside.id);
      expect(ids).not.toContain(outside.id);
    });

    it('người dùng khác không thấy nút hay cạnh của mình; cần đăng nhập; spaceId sai định dạng bị từ chối', async () => {
      const mine = await create({ type: 'NOTE', title: 'Bản đồ riêng tư' });
      const other = (await http.get('/api/v1/knowledge/graph').set(auth(tokenOther)).expect(200)).body;
      expect(other.nodes.some((n: { id: string }) => n.id === mine.id)).toBe(false);
      await http.get('/api/v1/knowledge/graph').expect(401);
      await http.get('/api/v1/knowledge/graph?spaceId=abc').set(auth(token)).expect(400);
    });
  });

  describe('Sự kiện trên Bản đồ (QD-63, QD-65)', () => {
    it('types=NOTE,TASK,EVENT: sự kiện có đủ như việc, trừ khối giờ và lần đã qua của sự kiện lặp chưa nối ghi chú', async () => {
      const space = (await http.post('/api/v1/spaces').set(auth(token)).send({ name: 'Bản đồ có sự kiện' }).expect(201)).body.id;
      const start = new Date(Date.now() + 86400000).toISOString();
      const weekly = { freq: 'WEEKLY', interval: 1 };
      const n = await create({ type: 'NOTE', title: 'Biên bản họp', spaceId: space });
      const t = await create({ type: 'TASK', title: 'Chuẩn bị slide', spaceId: space });
      const meeting = await create({ type: 'EVENT', title: 'Họp nhóm', startAt: start, spaceId: space });
      const lone = await create({ type: 'EVENT', title: 'Hội thảo', startAt: start, spaceId: space });
      const block = await create({ type: 'EVENT', title: '⏱ Chuẩn bị slide', startAt: start, spaceId: space, metadata: { blockFor: t.id } });
      // Lớp học lặp hằng tuần: hai lần đã qua (đã sinh lần sau), một lần đã qua có ghi chú, lần mới nhất
      const pastA = await create({ type: 'EVENT', title: 'Lớp học', startAt: start, spaceId: space, recurrence: weekly });
      const pastB = await create({ type: 'EVENT', title: 'Lớp học', startAt: start, spaceId: space, recurrence: weekly });
      const pastNoted = await create({ type: 'EVENT', title: 'Lớp học', startAt: start, spaceId: space, recurrence: weekly });
      const latest = await create({ type: 'EVENT', title: 'Lớp học', startAt: start, spaceId: space, recurrence: weekly });
      await prisma.object.updateMany({ where: { id: { in: [pastA.id, pastB.id, pastNoted.id] } }, data: { recurrenceSpawned: true } });
      await http.post('/api/v1/relations').set(auth(token)).send({ fromObjectId: meeting.id, toObjectId: n.id, relationType: 'RELATES_TO' }).expect(201);
      await http.post('/api/v1/relations').set(auth(token)).send({ fromObjectId: n.id, toObjectId: pastNoted.id, relationType: 'RELATES_TO' }).expect(201);
      await http.post('/api/v1/relations').set(auth(token)).send({ fromObjectId: block.id, toObjectId: t.id, relationType: 'RELATES_TO' }).expect(201);

      const g = (await http.get(`/api/v1/knowledge/graph?spaceId=${space}&types=NOTE,TASK,EVENT`).set(auth(token)).expect(200)).body;
      const ids = g.nodes.map((x: { id: string }) => x.id);
      expect(ids.sort()).toEqual([n.id, t.id, meeting.id, lone.id, pastNoted.id, latest.id].sort());
      for (const hidden of [block.id, pastA.id, pastB.id]) expect(ids).not.toContain(hidden);
      expect(g.edges).toHaveLength(2);

      // Chỉ xin ghi chú, việc: không có sự kiện nào
      const g2 = (await http.get(`/api/v1/knowledge/graph?spaceId=${space}&types=NOTE,TASK`).set(auth(token)).expect(200)).body;
      expect(g2.nodes.map((x: { id: string }) => x.id).sort()).toEqual([n.id, t.id].sort());
    });

    it('QD-78 includeId: mục đang nối luôn có trên bản đồ (việc đã huỷ, khối giờ, lần cũ của sự kiện lặp); mục người khác, loại không xin thì không', async () => {
      const space = (await http.post('/api/v1/spaces').set(auth(token)).send({ name: 'Nối trên bản đồ' }).expect(201)).body.id;
      const start = new Date(Date.now() + 86400000).toISOString();
      const weekly = { freq: 'WEEKLY', interval: 1 };
      const t = await create({ type: 'TASK', title: 'Việc chuẩn bị', spaceId: space });
      const cancelled = await create({ type: 'TASK', title: 'Việc đã huỷ', spaceId: space, status: 'CANCELLED' });
      const block = await create({ type: 'EVENT', title: '⏱ Việc chuẩn bị', startAt: start, spaceId: space, metadata: { blockFor: t.id } });
      const oldA = await create({ type: 'EVENT', title: 'Lớp học', startAt: start, spaceId: space, recurrence: weekly });
      await create({ type: 'EVENT', title: 'Lớp học', startAt: start, spaceId: space, recurrence: weekly });
      await prisma.object.update({ where: { id: oldA.id }, data: { recurrenceSpawned: true } });
      const foreign = await http.post('/api/v1/objects').set(auth(tokenOther)).send({ type: 'NOTE', title: 'Của người khác' }).expect(201);

      const ids = async (includeId: string, types = 'NOTE,TASK,EVENT') =>
        ((await http.get(`/api/v1/knowledge/graph?spaceId=${space}&types=${types}&includeId=${includeId}`).set(auth(token)).expect(200)).body.nodes as { id: string }[]).map((x) => x.id);
      expect(await ids(cancelled.id)).toContain(cancelled.id);
      expect(await ids(block.id)).toContain(block.id);
      expect(await ids(oldA.id)).toContain(oldA.id);
      // Không kèm thì vẫn ẩn như cũ
      const plain = (await http.get(`/api/v1/knowledge/graph?spaceId=${space}&types=NOTE,TASK,EVENT`).set(auth(token)).expect(200)).body.nodes as { id: string }[];
      for (const hidden of [cancelled.id, block.id, oldA.id]) expect(plain.some((x) => x.id === hidden)).toBe(false);
      // Mục của người khác, loại không xin: không kèm
      expect(await ids(foreign.body.id)).not.toContain(foreign.body.id);
      expect(await ids(block.id, 'NOTE,TASK')).not.toContain(block.id);
      await http.get(`/api/v1/knowledge/graph?includeId=abc`).set(auth(token)).expect(400);
    });
  });

  describe('Vị trí trên Bản đồ PUT /knowledge/positions (QD-59)', () => {
    const save = (positions: { id: string; x: unknown; y: unknown }[], t = token) =>
      http.put('/api/v1/knowledge/positions').set(auth(t)).send({ positions });
    const graphOf = async (space: string) =>
      (await http.get(`/api/v1/knowledge/graph?spaceId=${space}&types=NOTE,TASK`).set(auth(token)).expect(200)).body as {
        nodes: { id: string; x: number | null; y: number | null }[];
      };
    const newSpace = async (name: string) => (await http.post('/api/v1/spaces').set(auth(token)).send({ name }).expect(201)).body.id as string;

    it('lưu rồi bản đồ trả x, y; lưu lại thì ghi đè; mục chưa lưu là null', async () => {
      const space = await newSpace('Vị trí');
      const a = await create({ type: 'NOTE', title: 'VT-A', spaceId: space });
      const b = await create({ type: 'TASK', title: 'VT-B', spaceId: space });
      const c = await create({ type: 'NOTE', title: 'VT-C', spaceId: space });
      expect((await save([{ id: a.id, x: 120.5, y: -40 }, { id: b.id, x: 300, y: 200 }]).expect(200)).body).toEqual({ saved: 2 });
      await save([{ id: a.id, x: 10, y: 20 }]).expect(200);
      const g = await graphOf(space);
      const at = (id: string) => g.nodes.find((n) => n.id === id);
      expect(at(a.id)).toMatchObject({ x: 10, y: 20 });
      expect(at(b.id)).toMatchObject({ x: 300, y: 200 });
      expect(at(c.id)).toMatchObject({ x: null, y: null });
    });

    it('mục của người khác: bỏ qua, không lưu; sai định dạng, số quá lớn → 400; cần đăng nhập', async () => {
      const space = await newSpace('Vị trí riêng');
      const mine = await create({ type: 'NOTE', title: 'VT riêng', spaceId: space });
      expect((await save([{ id: mine.id, x: 1, y: 1 }], tokenOther).expect(200)).body).toEqual({ saved: 0 });
      expect((await graphOf(space)).nodes.find((n) => n.id === mine.id)).toMatchObject({ x: null, y: null });
      await save([{ id: 'abc', x: 1, y: 1 }]).expect(400);
      await save([{ id: mine.id, x: 'a', y: 1 }]).expect(400);
      await save([{ id: mine.id, x: 1e9, y: 1 }]).expect(400);
      await http.put('/api/v1/knowledge/positions').send({ positions: [] }).expect(401);
    });

    it('chuyển mục sang chủ đề khác thì bỏ vị trí; xoá hẳn mục thì vị trí xoá theo', async () => {
      const s1 = await newSpace('VT nguồn');
      const s2 = await newSpace('VT đích');
      const n = await create({ type: 'NOTE', title: 'VT chuyển', spaceId: s1 });
      const m = await create({ type: 'NOTE', title: 'VT xoá', spaceId: s1 });
      await save([{ id: n.id, x: 5, y: 5 }, { id: m.id, x: 6, y: 6 }]).expect(200);

      await http.post(`/api/v1/objects/${n.id}/spaces/${s2}`).set(auth(token)).expect(201);
      expect((await graphOf(s2)).nodes.find((x) => x.id === n.id)).toMatchObject({ x: null, y: null });

      await http.patch(`/api/v1/objects/${m.id}/lifecycle`).set(auth(token)).send({ action: 'TRASH' }).expect(200);
      await http.delete(`/api/v1/objects/${m.id}`).set(auth(token)).expect(200);
      expect(await prisma.mapPosition.count({ where: { objectId: m.id } })).toBe(0);
    });
  });
});
