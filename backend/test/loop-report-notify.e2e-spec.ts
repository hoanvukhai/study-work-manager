import { INestApplication } from '@nestjs/common';
import { PrismaService } from '../src/prisma/prisma.service';
import { NotificationsService } from '../src/notifications/notifications.service';
import { ReportsService } from '../src/reports/reports.service';
import { createApp, D, H, makeApi } from './loop-helpers';

describe('Vòng Tri–Hành — Báo cáo, thông báo, Admin, xuất dữ liệu (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let reports: ReportsService;
  let notifications: NotificationsService;
  let api: ReturnType<typeof makeApi>;

  beforeAll(async () => {
    app = await createApp();
    prisma = app.get(PrismaService);
    reports = app.get(ReportsService);
    notifications = app.get(NotificationsService);
    api = makeApi(app);
  });
  afterAll(async () => {
    await app.close();
  });

  const reflect = (t: string, body: object) => api.post(t, '/loop/reflections', body);
  const notifs = async (t: string) =>
    (await api.get(t, '/notifications?limit=100').expect(200)).body.items as { type: string; message: string; title: string; isRead: boolean; objectId: string | null; data: Record<string, unknown> }[];

  describe('L4 — chỉ số vòng lặp trong báo cáo tuần', () => {
    it('E-RP-01 đếm đúng đã đúc kết / bỏ qua / đang chờ, bài học, ghi chú lớn lên, việc sinh từ ghi chú', async () => {
      const u = await api.newUser();
      const n1 = await api.note(u.token, 'Ghi chú 1');
      const t1 = await api.doneTask(u.token, 'T1');
      const t2 = await api.doneTask(u.token, 'T2');
      const t3 = await api.doneTask(u.token, 'T3');
      const t4 = await api.doneTask(u.token, 'T4');
      const t5 = await api.doneTask(u.token, 'T5');
      await api.doneTask(u.token, 'T6'); // đang chờ
      await reflect(u.token, { objectId: t1.id, kind: 'APPEND_OTHER', noteId: n1.id, content: 'Bài 1' }).expect(201);
      await reflect(u.token, { objectId: t2.id, kind: 'APPEND_OTHER', noteId: n1.id, content: 'Bài 2' }).expect(201);
      await reflect(u.token, { objectId: t3.id, kind: 'NEW_NOTE', content: 'Bài 3' }).expect(201);
      await reflect(u.token, { objectId: t4.id, kind: 'NEW_NOTE', content: 'Bài 4' }).expect(201);
      await reflect(u.token, { objectId: t5.id, kind: 'SKIPPED' }).expect(201);
      // 2 việc sinh từ ghi chú, 1 đã xong
      const s1 = (await api.post(u.token, '/loop/spawn', { sourceId: n1.id, title: 'Sinh 1' }).expect(201)).body;
      await api.post(u.token, '/loop/spawn', { sourceId: n1.id, title: 'Sinh 2' }).expect(201);
      await api.patch(u.token, `/objects/${s1.id}`, { status: 'DONE' }).expect(200);

      const r = await reports.getWeekly(u.id, 0, new Date());
      expect(r.loop).toMatchObject({
        doneEligible: 7, // T1..T6 + việc sinh từ ghi chú đã xong
        reflected: 4,
        skipped: 1,
        pending: 2,
        reflectionRate: 57,
        lessonsWritten: 4,
        notesEnriched: 3,
        spawnedCreated: 2,
        spawnedDone: 1,
      });
      expect(r.loop.topNotes[0]).toEqual({ id: n1.id, title: 'Ghi chú 1', lessons: 2 });
      expect(r.vsPreviousWeek.lessonsWritten).toBe(4);
      // đi qua HTTP cũng có khối loop
      const http = (await api.get(u.token, '/reports/weekly').expect(200)).body;
      expect(http.loop.lessonsWritten).toBe(4);
    });

    it('E-RP-02 ranh giới tuần theo giờ Việt Nam: 23:30 Chủ nhật vào tuần cũ, 00:30 thứ Hai vào tuần sau', async () => {
      const u = await api.newUser();
      const sun = await api.doneTask(u.token, 'Chủ nhật 23:30');
      const mon = await api.doneTask(u.token, 'Thứ Hai 00:30');
      await prisma.object.update({ where: { id: sun.id }, data: { completedAt: new Date('2026-11-01T16:30:00Z') } }); // 23:30 CN 01/11 (VN)
      await prisma.object.update({ where: { id: mon.id }, data: { completedAt: new Date('2026-11-01T17:30:00Z') } }); // 00:30 T2 02/11 (VN)
      const week1 = await reports.getWeekly(u.id, 0, new Date('2026-10-28T05:00:00Z'));
      const week2 = await reports.getWeekly(u.id, 0, new Date('2026-11-03T05:00:00Z'));
      expect(week1.weekStart).toBe('2026-10-26');
      expect(week1.loop.doneEligible).toBe(1);
      expect(week2.weekStart).toBe('2026-11-02');
      expect(week2.loop.doneEligible).toBe(1);
    });

    it('không có việc đáng đúc kết → tỉ lệ null (không bịa số)', async () => {
      const u = await api.newUser();
      const r = (await api.get(u.token, '/reports/weekly').expect(200)).body;
      expect(r.loop).toMatchObject({ doneEligible: 0, reflectionRate: null, lessonsWritten: 0, topNotes: [] });
    });
  });

  describe('L6 — nhắc đúc kết bằng thông báo', () => {
    it('E-NT-01/02 sự kiện vừa kết thúc trong Không gian bật nhắc → đúng một thông báo; đúc kết xong thì đã đọc', async () => {
      const u = await api.newUser();
      const s = await api.space(u.token, 'Môn Mạng', { enableReflect: true });
      const ev = await api.create(u.token, {
        type: 'EVENT',
        title: 'Buổi học Mạng',
        startAt: new Date(Date.now() - 2 * H).toISOString(),
        endAt: new Date(Date.now() - 1 * H).toISOString(),
        spaceId: s.id,
      });
      await notifications.scanAndCreate(new Date());
      await notifications.scanAndCreate(new Date());
      let mine = (await notifs(u.token)).filter((n) => n.type === 'REFLECT_EVENT');
      expect(mine).toHaveLength(1);
      expect(mine[0]).toMatchObject({ objectId: ev.id, title: 'Ghi lại điều rút ra?', isRead: false });
      expect(mine[0].message).toBe('Buổi «Buổi học Mạng» vừa kết thúc. Bạn rút ra được gì?');
      expect(mine[0].data).toEqual({ action: 'reflect', objectId: ev.id });

      await reflect(u.token, { objectId: ev.id, kind: 'NEW_NOTE', content: 'Rút ra gì đó', source: 'REMINDER' }).expect(201);
      mine = (await notifs(u.token)).filter((n) => n.type === 'REFLECT_EVENT');
      expect(mine[0].isRead).toBe(true);
    });

    it('E-NT-01b sự kiện chưa kết thúc, quá 12 giờ, hoặc Không gian không bật → không nhắc', async () => {
      const u = await api.newUser();
      const on = await api.space(u.token, 'Có bật', { enableReflect: true });
      const off = await api.space(u.token, 'Không bật');
      await api.create(u.token, { type: 'EVENT', title: 'Đang diễn ra', startAt: new Date(Date.now() - 1 * H).toISOString(), endAt: new Date(Date.now() + 1 * H).toISOString(), spaceId: on.id });
      await api.create(u.token, { type: 'EVENT', title: 'Quá lâu', startAt: new Date(Date.now() - 20 * H).toISOString(), endAt: new Date(Date.now() - 19 * H).toISOString(), spaceId: on.id });
      await api.create(u.token, { type: 'EVENT', title: 'Không gian tắt', startAt: new Date(Date.now() - 2 * H).toISOString(), endAt: new Date(Date.now() - 1 * H).toISOString(), spaceId: off.id });
      await notifications.scanAndCreate(new Date());
      expect((await notifs(u.token)).filter((n) => n.type === 'REFLECT_EVENT')).toHaveLength(0);
    });

    it('E-NT-03 tối Chủ nhật 20:05 giờ VN: một thông báo "Đúc kết tuần", không lặp lại trong tuần', async () => {
      const u = await api.newUser();
      const a = await api.doneTask(u.token, 'Việc A');
      const b = await api.doneTask(u.token, 'Việc B');
      for (const t of [a, b]) await prisma.object.update({ where: { id: t.id }, data: { completedAt: new Date('2026-10-30T05:00:00Z') } });
      const sunday = new Date('2026-11-01T13:05:00Z'); // 20:05 Chủ nhật 01/11 (VN)
      await notifications.scanAndCreate(sunday);
      await notifications.scanAndCreate(new Date('2026-11-01T14:00:00Z'));
      const weekly = (await notifs(u.token)).filter((n) => n.type === 'REFLECT_WEEKLY');
      expect(weekly).toHaveLength(1);
      expect(weekly[0].message).toBe('Tuần này còn 2 mục chờ đúc kết. Dành 10 phút nhìn lại nhé.');
      expect(weekly[0].data).toEqual({ action: 'open', href: '/reports#duc-ket' });
    });

    it('E-NT-03b chưa tới 20:00 Chủ nhật hoặc không phải Chủ nhật → không nhắc', async () => {
      const u = await api.newUser();
      const a = await api.doneTask(u.token, 'Việc A');
      await prisma.object.update({ where: { id: a.id }, data: { completedAt: new Date('2026-10-30T05:00:00Z') } });
      await notifications.scanAndCreate(new Date('2026-11-01T12:55:00Z')); // 19:55 CN
      await notifications.scanAndCreate(new Date('2026-10-31T13:05:00Z')); // 20:05 thứ Bảy
      expect((await notifs(u.token)).filter((n) => n.type === 'REFLECT_WEEKLY')).toHaveLength(0);
    });

    it('E-NT-04 tắt nhắc đúc kết hoặc đang giờ yên lặng → không có thông báo', async () => {
      const off = await api.newUser();
      await api.patch(off.token, '/notifications/settings', { enableReflect: false }).expect(200);
      const quiet = await api.newUser();
      await api.patch(quiet.token, '/notifications/settings', { quietHoursEnabled: true, quietStartMinute: 0, quietEndMinute: 1439 }).expect(200);
      for (const u of [off, quiet]) {
        const t = await api.doneTask(u.token, 'Việc');
        await prisma.object.update({ where: { id: t.id }, data: { completedAt: new Date('2026-10-30T05:00:00Z') } });
      }
      await notifications.scanAndCreate(new Date('2026-11-01T13:05:00Z'));
      expect((await notifs(off.token)).filter((n) => n.type === 'REFLECT_WEEKLY')).toHaveLength(0);
      expect((await notifs(quiet.token)).filter((n) => n.type === 'REFLECT_WEEKLY')).toHaveLength(0);
    });
  });

  it('E-AD-01 thống kê Admin có khối loop và KHÔNG lộ nội dung bài học hay tiêu đề', async () => {
    const u = await api.newUser();
    const admin = await api.newUser('admin');
    await prisma.user.update({ where: { id: admin.id }, data: { role: 'ADMIN' } });
    const secretTitle = 'Tiêu đề bí mật XYZ-9981';
    const secretLesson = 'Nội dung bài học bí mật QWE-4417';
    const t = await api.doneTask(u.token, secretTitle);
    await reflect(u.token, { objectId: t.id, kind: 'NEW_NOTE', content: secretLesson }).expect(201);
    const n = await api.note(u.token, 'Nguồn');
    await api.post(u.token, '/loop/spawn', { sourceId: n.id, title: 'Việc từ ghi chú' }).expect(201);

    const res = await api.get(admin.token, '/admin/stats').expect(200);
    expect(res.body.loop.spawned14d).toBeGreaterThanOrEqual(1);
    expect(res.body.loop.usersReflecting14d).toBeGreaterThanOrEqual(1);
    expect(res.body.loop.reflections14d).toHaveLength(14);
    expect(res.body.loop.reflections14d.reduce((s: number, d: { written: number }) => s + d.written, 0)).toBeGreaterThanOrEqual(1);
    const text = JSON.stringify(res.body);
    expect(text).not.toContain(secretTitle);
    expect(text).not.toContain(secretLesson);
    // người dùng thường không gọi được
    await api.get(u.token, '/admin/stats').expect(403);
  });

  it('E-EX-01 xuất dữ liệu có reflections và nhãn liên kết', async () => {
    const u = await api.newUser();
    const n = await api.note(u.token, 'Nguồn');
    const task = (await api.post(u.token, '/loop/spawn', { sourceId: n.id, excerpt: '- [ ] Làm bài' }).expect(201)).body;
    await reflect(u.token, { objectId: task.id, kind: 'APPEND_SOURCE', noteId: n.id, content: 'Đã làm xong' }).expect(201);
    const d = (await api.get(u.token, '/account/export').expect(200)).body;
    expect(d.counts.reflections).toBe(1);
    expect(d.reflections[0]).toMatchObject({ kind: 'APPEND_SOURCE', objectId: task.id, noteId: n.id });
    const spawnedRel = d.relations.find((r: { relationType: string }) => r.relationType === 'SPAWNED_FROM');
    expect(spawnedRel.label).toBe('- [ ] Làm bài');
    // không lộ dữ liệu người khác
    const other = await api.newUser();
    const od = (await api.get(other.token, '/account/export').expect(200)).body;
    expect(od.counts.reflections).toBe(0);
  });

  it('thông số: việc lặp hằng ngày không bị hỏi; việc con không bị hỏi trừ khi sinh từ ghi chú', async () => {
    const u = await api.newUser();
    const daily = await api.create(u.token, { type: 'TASK', title: 'Mỗi ngày', estimatedMinutes: 120, dueDate: new Date(Date.now() + D).toISOString(), recurrence: { freq: 'DAILY', interval: 1 } });
    const r = (await api.patch(u.token, `/objects/${daily.id}`, { status: 'DONE' }).expect(200)).body;
    expect(r.reflection).toBeUndefined();
    const parent = await api.create(u.token, { type: 'TASK', title: 'Việc cha' });
    const child = await api.create(u.token, { type: 'TASK', title: 'Việc con', estimatedMinutes: 120 });
    await api.post(u.token, '/relations', { fromObjectId: parent.id, toObjectId: child.id, relationType: 'PARENT_OF' }).expect(201);
    const rc = (await api.patch(u.token, `/objects/${child.id}`, { status: 'DONE' }).expect(200)).body;
    expect(rc.reflection).toBeUndefined();
    const info = (await api.get(u.token, `/loop/objects/${child.id}`).expect(200)).body;
    expect(info.experience.eligibility.suppressedBy).toBe('CHILD');
  });
});
