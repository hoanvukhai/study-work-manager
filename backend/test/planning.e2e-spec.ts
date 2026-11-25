import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { AllExceptionsFilter } from '../src/common/filters/http-exception.filter';

describe('Trụ Kế hoạch (e2e) — mốc, gợi ý hôm nay', () => {
  let app: INestApplication;
  let http: ReturnType<typeof request>;
  let token: string;
  let tokenOther: string;

  const auth = (t: string) => ({ Authorization: `Bearer ${t}` });

  async function register(email: string) {
    const res = await http
      .post('/api/v1/auth/register')
      .send({ email, password: 'Password123!', fullName: 'Người Dùng Kế Hoạch' })
      .expect(201);
    return res.body.accessToken as string;
  }

  async function createObj(body: Record<string, unknown>, t = token) {
    return (await http.post('/api/v1/objects').set(auth(t)).send(body).expect(201)).body;
  }

  const link = (from: string, to: string, relationType: string, t = token) =>
    http.post('/api/v1/relations').set(auth(t)).send({ fromObjectId: from, toObjectId: to, relationType });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalFilters(new AllExceptionsFilter());
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));
    await app.init();
    http = request(app.getHttpServer());
    token = await register('plan1@test.local');
    tokenOther = await register('plan2@test.local');
  });

  afterAll(async () => {
    await app.close();
  });

  describe('«Đang chờ» (DEPENDS_ON) đã bỏ (QD-48, QD-84)', () => {
    it('E-PL-12 API không nhận DEPENDS_ON và REFERENCES nữa; chỉ còn RELATES_TO và PARENT_OF', async () => {
      const a = (await createObj({ type: 'TASK', title: 'A' })).id;
      const b = (await createObj({ type: 'TASK', title: 'B' })).id;
      const n = (await createObj({ type: 'NOTE', title: 'N' })).id;
      const r = await link(a, b, 'DEPENDS_ON').expect(400);
      expect(String(r.body.message)).toContain('RELATES_TO hoặc PARENT_OF');
      await link(n, a, 'PARENT_OF').expect(400);
      await link(a, n, 'REFERENCES').expect(400);
      await link(a, n, 'RELATES_TO').expect(201);
    });
  });

  describe('PARENT_OF chỉ còn để gắn việc vào Mốc (QD-46)', () => {
    it('E-PL-10 việc thường không làm cha được (việc con thay bằng «Các bước»); một việc thuộc tối đa một mốc', async () => {
      const t1 = (await createObj({ type: 'TASK', title: 'Việc thường 1' })).id;
      const t2 = (await createObj({ type: 'TASK', title: 'Việc thường 2' })).id;
      const notChild = await link(t1, t2, 'PARENT_OF').expect(400);
      expect(notChild.body.message).toContain('Các bước');

      const m1 = (await createObj({ type: 'TASK', kind: 'MILESTONE', title: 'Mốc 1' })).id;
      const m2 = (await createObj({ type: 'TASK', kind: 'MILESTONE', title: 'Mốc 2' })).id;
      await link(m1, t2, 'PARENT_OF').expect(201);
      const second = await link(m2, t2, 'PARENT_OF').expect(400);
      expect(second.body.message).toContain('đã thuộc một mốc khác');
      await link(m1, m2, 'PARENT_OF').expect(400); // mốc không nằm trong mốc
    });

    it('E-PL-11 Mốc và việc phải cùng Không gian', async () => {
      const s = (await http.post('/api/v1/spaces').set(auth(token)).send({ name: 'Khác' }).expect(201)).body;
      const m = (await createObj({ type: 'TASK', kind: 'MILESTONE', title: 'Mốc ở mặc định' })).id;
      const t = (await createObj({ type: 'TASK', title: 'Việc ở Khác', spaceId: s.id })).id;
      const r = await link(m, t, 'PARENT_OF').expect(400);
      expect(r.body.message).toContain('cùng một Không gian');
    });
  });

  describe('Dời hạn', () => {
    it('E-PL-13 không còn cảnh báo «làm trễ việc đang chờ» (planningWarnings) vì «Đang chờ» đã bỏ', async () => {
      const day = 24 * 3600 * 1000;
      const t = (await createObj({ type: 'TASK', title: 'Dời hạn', dueDate: new Date(Date.now() + 2 * day).toISOString() })).id;
      const res = await http.patch(`/api/v1/objects/${t}`).set(auth(token)).send({ dueDate: new Date(Date.now() + 9 * day).toISOString() }).expect(200);
      expect(res.body.planningWarnings).toBeUndefined();
    });
  });

  describe('GET /planning/overview', () => {
    it('E-PL-14 gợi ý không còn danh sách «bị chặn»; việc khẩn cấp được gợi ý', async () => {
      const urgent = (await createObj({ type: 'TASK', title: 'Việc khẩn', priority: 'URGENT' })).id;
      const res = (await http.get('/api/v1/planning/overview').set(auth(token)).expect(200)).body;
      expect(res.blocked).toBeUndefined();
      expect(res.suggestions.some((s: { id: string }) => s.id === urgent)).toBe(true);
    });

    it('thời gian ước lượng cộng vào mức tải; Note không có thời gian ước lượng', async () => {
      const due = new Date(Date.now() + 2 * 24 * 3600 * 1000).toISOString();
      const t = await createObj({ type: 'TASK', title: 'Có ước lượng', dueDate: due, estimatedMinutes: 90 });
      expect(t.estimatedMinutes).toBe(90);
      const note = await createObj({ type: 'NOTE', title: 'Ghi chú', estimatedMinutes: 30 });
      expect(note.estimatedMinutes).toBeNull();

      const res = (await http.get('/api/v1/planning/overview').set(auth(token)).expect(200)).body;
      expect(res.workload.plannedMinutes).toBeGreaterThanOrEqual(90);
      await http.patch(`/api/v1/objects/${t.id}`).set(auth(token)).send({ estimatedMinutes: 0 }).expect(400);
    });

    it('người dùng khác không thấy việc của mình trong gợi ý', async () => {
      const mine = await createObj({ type: 'TASK', title: 'Riêng tư của plan1' });
      const other = (await http.get('/api/v1/planning/overview').set(auth(tokenOther)).expect(200)).body;
      expect(other.suggestions.some((s: { id: string }) => s.id === mine.id)).toBe(false);
      await http.get('/api/v1/planning/overview').expect(401);
    });
  });
});
