import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { AllExceptionsFilter } from '../src/common/filters/http-exception.filter';
import { PrismaService } from '../src/prisma/prisma.service';
import { startOfLocalWeek } from '../src/common/timezone';

const D = 24 * 3600 * 1000;
const lastWeek = () => new Date(startOfLocalWeek(new Date()).getTime() - 3 * D);

describe('Báo cáo tuần (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let http: ReturnType<typeof request>;
  let counter = 0;

  const auth = (t: string) => ({ Authorization: `Bearer ${t}` });
  async function newUser() {
    counter += 1;
    const res = await http
      .post('/api/v1/auth/register')
      .send({ email: `rep${counter}@test.local`, password: 'Password123!', fullName: 'Người Báo Cáo' })
      .expect(201);
    return { token: res.body.accessToken as string, id: res.body.user.id as string };
  }
  const create = async (t: string, body: Record<string, unknown>) => (await http.post('/api/v1/objects').set(auth(t)).send(body).expect(201)).body;
  const report = async (t: string, offset = 0) => (await http.get(`/api/v1/reports/weekly?offset=${offset}`).set(auth(t)).expect(200)).body;
  const setStatus = (t: string, id: string, status: string) => http.patch(`/api/v1/objects/${id}`).set(auth(t)).send({ status }).expect(200);

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalFilters(new AllExceptionsFilter());
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));
    await app.init();
    prisma = app.get(PrismaService);
    http = request(app.getHttpServer());
  });

  afterAll(async () => {
    await app.close();
  });

  it('báo cáo trống cho người dùng mới; tuần có đủ 7 ngày bắt đầu từ thứ Hai', async () => {
    const u = await newUser();
    const r = await report(u.token);
    expect(r.tasks).toMatchObject({ completed: 0, created: 0, dueInWeek: 0, onTimeRate: null });
    expect(r.study).toMatchObject({ reviews: 0, minutes: 0, retentionRate: null, activeDays: 0 });
    expect(r.days).toHaveLength(7);
    expect(new Date(`${r.weekStart}T12:00:00Z`).getUTCDay()).toBe(1); // thứ Hai
    expect(new Date(`${r.weekEnd}T12:00:00Z`).getUTCDay()).toBe(0); // Chủ nhật
    expect(r.isCurrentWeek).toBe(true);
  });

  it('việc vừa xong được tính vào hôm nay; mở lại thì không còn tính (completedAt được xoá)', async () => {
    const u = await newUser();
    const t = await create(u.token, { type: 'TASK', title: 'Xong rồi' });
    await setStatus(u.token, t.id, 'DONE');

    let r = await report(u.token);
    expect(r.tasks.completed).toBe(1);
    expect(r.tasks.created).toBe(1);
    expect(r.days.reduce((s: number, d: { tasksCompleted: number }) => s + d.tasksCompleted, 0)).toBe(1);
    expect((await prisma.object.findUnique({ where: { id: t.id } }))!.completedAt).not.toBeNull();

    await setStatus(u.token, t.id, 'TODO');
    r = await report(u.token);
    expect(r.tasks.completed).toBe(0);
    expect((await prisma.object.findUnique({ where: { id: t.id } }))!.completedAt).toBeNull();
  });

  it('sửa tiêu đề việc đã xong không làm dịch chuyển thời điểm hoàn thành sang tuần khác', async () => {
    const u = await newUser();
    const t = await create(u.token, { type: 'TASK', title: 'Cũ' });
    await setStatus(u.token, t.id, 'DONE');
    await prisma.object.update({ where: { id: t.id }, data: { completedAt: lastWeek() } }); // giữa tuần trước (thứ Sáu)
    await http.patch(`/api/v1/objects/${t.id}`).set(auth(u.token)).send({ title: 'Mới' }).expect(200);

    expect((await report(u.token, 0)).tasks.completed).toBe(0);
    expect((await report(u.token, 1)).tasks.completed).toBe(1);
  });

  it('tỉ lệ đúng hạn và so với tuần trước', async () => {
    const u = await newUser();
    const early = await create(u.token, { type: 'TASK', title: 'Xong sớm', dueDate: new Date(Date.now() + 3 * D).toISOString() });
    const late = await create(u.token, { type: 'TASK', title: 'Xong trễ', dueDate: new Date(Date.now() + 3 * D).toISOString() });
    await setStatus(u.token, early.id, 'DONE');
    await setStatus(u.token, late.id, 'DONE');
    await prisma.object.update({ where: { id: late.id }, data: { dueDate: new Date(Date.now() - D) } }); // hạn đã qua trước lúc xong

    for (let i = 0; i < 3; i++) {
      const t = await create(u.token, { type: 'TASK', title: `Tuần trước ${i}` });
      await setStatus(u.token, t.id, 'DONE');
      await prisma.object.update({ where: { id: t.id }, data: { completedAt: lastWeek() } });
    }

    const r = await report(u.token);
    expect(r.tasks.completed).toBe(2);
    expect(r.tasks.onTimeRate).toBe(50);
    expect(r.vsPreviousWeek.tasksCompleted).toBe(2 - 3);
  });

  it('thống kê học tập: lượt ôn, tỉ lệ nhớ, phút tập trung, số ngày hoạt động', async () => {
    const u = await newUser();
    const deck = await create(u.token, { type: 'DECK', title: 'Học' });
    await http
      .post(`/api/v1/study/decks/${deck.id}/cards`)
      .set(auth(u.token))
      .send({ cards: ['A', 'B', 'C', 'D'].map((front, i) => ({ front, back: String(i + 1) })) })
      .expect(201);
    const cards = (await http.get('/api/v1/study/due?limit=10').set(auth(u.token)).expect(200)).body.cards;
    const grades = ['GOOD', 'EASY', 'AGAIN', 'GOOD'];
    for (let i = 0; i < 4; i++) {
      await http.post(`/api/v1/study/cards/${cards[i].id}/review`).set(auth(u.token)).send({ grade: grades[i] }).expect(200);
    }
    await http.post('/api/v1/study/sessions').set(auth(u.token)).send({ minutes: 25 }).expect(201);

    const r = await report(u.token);
    expect(r.study.reviews).toBe(4);
    expect(r.study.retentionRate).toBe(75);
    expect(r.study.minutes).toBe(25);
    expect(r.study.activeDays).toBe(1);
    expect(r.vsPreviousWeek.reviews).toBe(4);
    expect(r.vsPreviousWeek.minutes).toBe(25);
  });

  it('thống kê theo Không gian chỉ gồm việc đã xong trong tuần', async () => {
    const u = await newUser();
    const space = (await http.post('/api/v1/spaces').set(auth(u.token)).send({ name: 'Đồ án' }).expect(201)).body.id;
    for (const title of ['a', 'b']) {
      const t = await create(u.token, { type: 'TASK', title, spaceId: space });
      await setStatus(u.token, t.id, 'DONE');
    }
    await create(u.token, { type: 'TASK', title: 'chưa xong', spaceId: space });
    const r = await report(u.token);
    expect(r.topSpaces).toEqual([expect.objectContaining({ name: 'Đồ án', completed: 2 })]);
  });

  it('TG-4: báo cáo tuần theo Không gian tính cả phiên tập trung không gắn mục', async () => {
    const u = await newUser();
    const s1 = (await http.post('/api/v1/spaces').set(auth(u.token)).send({ name: 'Không gian 1' }).expect(201)).body.id;
    const s2 = (await http.post('/api/v1/spaces').set(auth(u.token)).send({ name: 'Không gian 2' }).expect(201)).body.id;
    await http.post('/api/v1/study/sessions').set(auth(u.token)).send({ minutes: 25, spaceId: s1 }).expect(201);
    const r1 = (await http.get(`/api/v1/reports/weekly?spaceId=${s1}`).set(auth(u.token)).expect(200)).body;
    const r2 = (await http.get(`/api/v1/reports/weekly?spaceId=${s2}`).set(auth(u.token)).expect(200)).body;
    expect(r1.study.minutes).toBe(25);
    expect(r2.study.minutes).toBe(0);
  });

  it('cách ly dữ liệu giữa người dùng; kiểm tra tham số', async () => {
    const a = await newUser();
    const b = await newUser();
    const t = await create(a.token, { type: 'TASK', title: 'Của A' });
    await setStatus(a.token, t.id, 'DONE');
    expect((await report(b.token)).tasks.completed).toBe(0);

    await http.get('/api/v1/reports/weekly?offset=-1').set(auth(a.token)).expect(400);
    await http.get('/api/v1/reports/weekly?offset=9999').set(auth(a.token)).expect(400);
    await http.get('/api/v1/reports/weekly').expect(401);
  });

  it('biểu đồ hoạt động 16 tuần & cơ cấu công việc theo Không gian', async () => {
    const u = await newUser();
    const s1 = (await http.post('/api/v1/spaces').set(auth(u.token)).send({ name: 'Bento 1' }).expect(201)).body.id;
    const s2 = (await http.post('/api/v1/spaces').set(auth(u.token)).send({ name: 'Bento 2' }).expect(201)).body.id;

    const tDone = await create(u.token, { type: 'TASK', title: 'Đã xong', spaceId: s1 });
    await setStatus(u.token, tDone.id, 'DONE');
    const tProg = await create(u.token, { type: 'TASK', title: 'Đang làm', spaceId: s1 });
    await setStatus(u.token, tProg.id, 'IN_PROGRESS');
    await create(u.token, { type: 'TASK', title: 'Quá hạn', spaceId: s1, dueDate: new Date(Date.now() - D).toISOString() });
    await create(u.token, { type: 'NOTE', title: 'Ghi chú hoạt động', spaceId: s1 });
    await create(u.token, { type: 'TASK', title: 'Việc bên khác', spaceId: s2 });
    await http.post('/api/v1/study/sessions').set(auth(u.token)).send({ minutes: 25, spaceId: s1 }).expect(201);

    const r = (await http.get(`/api/v1/reports/activity?spaceId=${s1}&weeks=12`).set(auth(u.token)).expect(200)).body;
    expect(r.weeks).toBe(12);
    expect(r.days).toHaveLength(12 * 7);
    expect(new Date(`${r.startDate}T12:00:00Z`).getUTCDay()).toBe(1);
    expect(r.activeDays).toBe(1);
    expect(r.currentStreak).toBe(1);
    expect(r.longestStreak).toBe(1);
    expect(r.totals).toEqual({ tasksCompleted: 1, notesTouched: 1, reviews: 0, minutes: 25 });
    expect(r.taskBreakdown).toMatchObject({ todo: 1, inProgress: 1, done: 1, overdue: 1, total: 3 });

    const rOther = (await http.get(`/api/v1/reports/activity?spaceId=${s2}`).set(auth(u.token)).expect(200)).body;
    expect(rOther.days).toHaveLength(16 * 7);
    expect(rOther.activeDays).toBe(0);
    expect(rOther.taskBreakdown).toMatchObject({ todo: 1, inProgress: 0, done: 0, overdue: 0, total: 1 });

    await http.get('/api/v1/reports/activity?weeks=1').set(auth(u.token)).expect(400);
    await http.get('/api/v1/reports/activity').expect(401);
  });
});
