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
      const src = await create({ type: 'NOTE', title: 'Nguồn', description: 'Đọc [[lý thuyết jwt]] trước' });
      expect((await relationsOf(src.id)).outgoing).toHaveLength(0);
      await http.patch(`/api/v1/objects/${src.id}`).set(auth(token)).send({ description: 'Vẫn nhắc [[Lý thuyết JWT]]' }).expect(200);
      expect((await relationsOf(src.id)).outgoing).toHaveLength(0);

      await http
        .post('/api/v1/relations')
        .set(auth(token))
        .send({ fromObjectId: src.id, toObjectId: target.id, relationType: 'RELATES_TO' })
        .expect(201);
      await http.patch(`/api/v1/objects/${src.id}`).set(auth(token)).send({ description: 'Hết nhắc' }).expect(200);
      const rel = (await relationsOf(src.id)).outgoing;
      expect(rel).toHaveLength(1);
      expect(rel[0].auto).toBe(false);
      // backlink: ghi chú được nối thấy liên kết đi vào
      expect((await relationsOf(target.id)).incoming.map((r: { fromObjectId: string }) => r.fromObjectId)).toEqual([src.id]);
    });
  });

  describe('Bản đồ tri thức GET /knowledge/graph', () => {
    it('trả các mục đang hoạt động và liên kết giữa chúng; không có mục Thùng rác', async () => {
      const a = await create({ type: 'TASK', title: 'G-Task' });
      const b = await create({ type: 'NOTE', title: 'G-Note' });
      const gone = await create({ type: 'NOTE', title: 'G-Gone' });
      await http.post('/api/v1/relations').set(auth(token)).send({ fromObjectId: a.id, toObjectId: b.id, relationType: 'REFERENCES' }).expect(201);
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

    it('QD-58 khu Bản đồ (types=NOTE,TASK): ghi chú và việc, kể cả chưa nối; không có Mốc, việc đã huỷ, sự kiện', async () => {
      const space = (await http.post('/api/v1/spaces').set(auth(token)).send({ name: 'Bản đồ chung' }).expect(201)).body.id;
      const n = await create({ type: 'NOTE', title: 'Dàn ý chương 2', spaceId: space });
      const t = await create({ type: 'TASK', title: 'Viết chương 2', spaceId: space });
      const done = await create({ type: 'TASK', title: 'Việc đã xong', spaceId: space, status: 'DONE' });
      const lone = await create({ type: 'TASK', title: 'Việc lẻ', spaceId: space });
      await create({ type: 'TASK', kind: 'MILESTONE', title: 'Mốc giữa kỳ', spaceId: space });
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
});
