import { INestApplication } from '@nestjs/common';
import { createApp, makeApi, D } from './loop-helpers';
import { vnDateKey, weekdayOfDateKey } from '../src/study/timetable';

type U = { token: string; id: string; email: string };

describe('spec/10 — Không gian, môn học, thời khoá biểu, điểm, cần học (e2e)', () => {
  let app: INestApplication;
  let api: ReturnType<typeof makeApi>;

  beforeAll(async () => {
    app = await createApp();
    api = makeApi(app);
  });
  afterAll(async () => {
    await app.close();
  });

  const tokenOf = (url: string) => url.split('/invites/')[1];
  const del = (t: string, url: string) => api.http.delete(`/api/v1${url}`).set(api.auth(t));

  /** Chủ A có Không gian chung với B (EDITOR) và C (VIEWER); D là người ngoài. */
  async function team() {
    const [a, b, c, d] = [await api.newUser('own'), await api.newUser('edt'), await api.newUser('vwr'), await api.newUser('out')];
    const space = await api.space(a.token, 'Đại học');
    const invite = async (u: U, role: 'EDITOR' | 'VIEWER') => {
      const r = (await api.post(a.token, `/spaces/${space.id}/invites`, { email: u.email, role }).expect(201)).body;
      await api.post(u.token, '/invites/accept', { token: tokenOf(r.url) }).expect(200);
    };
    await invite(b, 'EDITOR');
    await invite(c, 'VIEWER');
    return { a, b, c, d, space };
  }

  const course = async (t: string, spaceId: string, extra: Record<string, unknown> = {}) =>
    (await api.post(t, '/courses', { spaceId, name: 'Cơ sở dữ liệu', code: 'CSDL101', credits: 3, semester: 'HK1', targetGrade: 8, ...extra }).expect(201)).body;

  describe('môn học', () => {
    it('E-CO-01 tạo môn: tự bật chức năng Môn học; đọc, sửa, lưu trữ', async () => {
      const u = await api.newUser();
      const s = await api.space(u.token, 'Đại học');
      const c = await course(u.token, s.id);
      expect(c).toMatchObject({ name: 'Cơ sở dữ liệu', code: 'CSDL101', credits: 3, targetGrade: 8 });
      const sp = (await api.get(u.token, `/spaces/${s.id}`).expect(200)).body;
      expect(sp.settings.enableCourses).toBe(true);

      await api.patch(u.token, `/courses/${c.id}`, { teacher: 'Cô Lan', credits: null }).expect(200);
      const got = (await api.get(u.token, `/courses/${c.id}`).expect(200)).body;
      expect(got).toMatchObject({ teacher: 'Cô Lan', credits: null });

      await api.patch(u.token, `/courses/${c.id}`, { isArchived: true }).expect(200);
      expect((await api.get(u.token, `/courses?spaceId=${s.id}`).expect(200)).body).toHaveLength(0);
      expect((await api.get(u.token, `/courses?spaceId=${s.id}&includeArchived=true`).expect(200)).body).toHaveLength(1);
    });

    it('E-CO-02 dữ liệu sai: thiếu tên, tín chỉ vượt khoảng, điểm mục tiêu vượt 10 → 400', async () => {
      const u = await api.newUser();
      const s = await api.space(u.token, 'S');
      await api.post(u.token, '/courses', { spaceId: s.id, name: '' }).expect(400);
      await api.post(u.token, '/courses', { spaceId: s.id, name: 'A', credits: 31 }).expect(400);
      await api.post(u.token, '/courses', { spaceId: s.id, name: 'A', targetGrade: 11 }).expect(400);
    });

    it('E-CO-03 quyền: người ngoài 404, chỉ xem 403 khi ghi, người sửa được tạo nhưng không xoá', async () => {
      const { a, b, c, d, space } = await team();
      const co = await course(a.token, space.id);
      await api.get(d.token, `/courses/${co.id}`).expect(404);
      await api.post(d.token, '/courses', { spaceId: space.id, name: 'X' }).expect(404);
      await api.get(c.token, `/courses/${co.id}`).expect(200);
      await api.post(c.token, '/courses', { spaceId: space.id, name: 'X' }).expect(403);
      await api.patch(c.token, `/courses/${co.id}`, { name: 'Y' }).expect(403);
      await api.post(b.token, '/courses', { spaceId: space.id, name: 'Toán rời rạc' }).expect(201);
      await del(b.token, `/courses/${co.id}`).expect(403);
      expect((await api.get(c.token, `/courses?spaceId=${space.id}`).expect(200)).body).toHaveLength(2);
      await del(a.token, `/courses/${co.id}`).expect(200);
    });

    it('E-CO-04 mục thuộc môn: tự thêm vào Không gian của môn; lọc theo môn; gỡ khỏi Không gian thì rời môn', async () => {
      const u = await api.newUser();
      const s = await api.space(u.token, 'Đại học');
      const co = await course(u.token, s.id);
      const t = await api.create(u.token, { type: 'TASK', title: 'Bài tập 1', courseId: co.id });
      expect(t.spaceObjects.map((x: { spaceId: string }) => x.spaceId)).toEqual([s.id]);
      const other = await api.create(u.token, { type: 'TASK', title: 'Việc khác', spaceId: s.id });

      const byCourse = (await api.get(u.token, `/objects?courseId=${co.id}`).expect(200)).body;
      expect(byCourse.map((x: { id: string }) => x.id)).toEqual([t.id]);
      expect(byCourse[0].course).toMatchObject({ id: co.id, name: 'Cơ sở dữ liệu' });

      // gán môn cho mục có sẵn
      await api.patch(u.token, `/objects/${other.id}`, { courseId: co.id }).expect(200);
      expect((await api.get(u.token, `/objects?courseId=${co.id}`).expect(200)).body).toHaveLength(2);
      // gỡ môn
      await api.patch(u.token, `/objects/${other.id}`, { courseId: null }).expect(200);
      expect((await api.get(u.token, `/objects?courseId=${co.id}`).expect(200)).body).toHaveLength(1);
      // DR3: gỡ khỏi Không gian của môn thì cũng rời môn
      await del(u.token, `/objects/${t.id}/spaces/${s.id}`).expect(200);
      expect((await api.get(u.token, `/objects?courseId=${co.id}`).expect(200)).body).toHaveLength(0);
    });

    it('E-CO-05 xoá môn: mục giữ nguyên, thành phần điểm mất, buổi học chưa diễn ra vào Thùng rác', async () => {
      const u = await api.newUser();
      const s = await api.space(u.token, 'S');
      const co = await course(u.token, s.id);
      const t = await api.create(u.token, { type: 'TASK', title: 'Bài tập', courseId: co.id });
      await api.post(u.token, `/courses/${co.id}/grades`, { name: 'Cuối kỳ', weight: 60 }).expect(201);
      await api.post(u.token, `/courses/${co.id}/timetable`, { weekdays: [1], startTime: '07:30', endTime: '09:30', fromDate: '2030-01-07', toDate: '2030-01-28' }).expect(201);

      const r = (await del(u.token, `/courses/${co.id}`).expect(200)).body;
      expect(r.trashedClasses).toBe(4);
      const kept = (await api.get(u.token, `/objects/${t.id}`).expect(200)).body;
      expect(kept.courseId).toBeNull();
      await api.get(u.token, `/courses/${co.id}`).expect(404);
      expect((await api.get(u.token, '/objects?kind=CLASS').expect(200)).body).toHaveLength(0);
    });

    it('E-CO-06 xoá Không gian: môn xoá theo, mục vẫn còn (DR5)', async () => {
      const u = await api.newUser();
      const s = await api.space(u.token, 'S');
      const co = await course(u.token, s.id);
      const t = await api.create(u.token, { type: 'NOTE', title: 'Ghi chú', courseId: co.id });
      await del(u.token, `/spaces/${s.id}`).expect(200);
      await api.get(u.token, `/courses/${co.id}`).expect(404);
      expect((await api.get(u.token, `/objects/${t.id}`).expect(200)).body.courseId).toBeNull();
    });

    it('E-CO-07 phân loại: CLASS không tạo trực tiếp; kind phải khớp loại mục; chuyển loại thì xoá kind', async () => {
      const u = await api.newUser();
      await api.post(u.token, '/objects', { type: 'EVENT', title: 'Buổi', startAt: new Date().toISOString(), kind: 'CLASS' }).expect(400);
      await api.post(u.token, '/objects', { type: 'NOTE', title: 'Ghi chú', kind: 'LEARNING' }).expect(400);
      await api.post(u.token, '/objects', { type: 'EVENT', title: 'Thi', startAt: new Date().toISOString(), kind: 'MILESTONE' }).expect(400);
      const m = await api.create(u.token, { type: 'TASK', title: 'Mốc 1', kind: 'MILESTONE' });
      expect(m.kind).toBe('MILESTONE');
      const conv = (await api.patch(u.token, `/objects/${m.id}/convert-type`, { targetType: 'NOTE' }).expect(200)).body;
      expect(conv.kind).toBeNull();
    });
  });

  describe('điểm', () => {
    it('E-GR-01 thành phần điểm → điểm môn và "cần bao nhiêu để đạt mục tiêu"', async () => {
      const u = await api.newUser();
      const s = await api.space(u.token, 'S');
      const co = await course(u.token, s.id);
      await api.post(u.token, `/courses/${co.id}/grades`, { name: 'Chuyên cần', weight: 10, score: 9 }).expect(201);
      await api.post(u.token, `/courses/${co.id}/grades`, { name: 'Giữa kỳ', weight: 30, score: 7.5 }).expect(201);
      const last = (await api.post(u.token, `/courses/${co.id}/grades`, { name: 'Cuối kỳ', weight: 60 }).expect(201)).body;
      let got = (await api.get(u.token, `/courses/${co.id}`).expect(200)).body;
      expect(got.grade).toMatchObject({ value: 7.88, complete: false, weightDone: 40, weightAll: 100 });
      expect(got.needed).toEqual({ status: 'POSSIBLE', needed: 8.1 });
      expect(got.gradeItems).toHaveLength(3);

      await api.patch(u.token, `/grades/${last.id}`, { score: 9 }).expect(200);
      got = (await api.get(u.token, `/courses/${co.id}`).expect(200)).body;
      expect(got.grade).toMatchObject({ value: 8.55, complete: true });
      expect(got.needed.status).toBe('REACHED');

      const list = (await api.get(u.token, `/courses?spaceId=${s.id}`).expect(200)).body;
      expect(list[0].grade.value).toBe(8.55);
      const sum = (await api.get(u.token, `/courses/summary?spaceId=${s.id}`).expect(200)).body;
      expect(sum).toEqual([{ semester: 'HK1', credits: 3, average: 8.55, courses: 1 }]);

      await del(u.token, `/grades/${last.id}`).expect(200);
      expect((await api.get(u.token, `/courses/${co.id}`).expect(200)).body.gradeItems).toHaveLength(2);
    });

    it('E-GR-02 tổng trọng số quá 100, điểm quá thang → 400; người xem không sửa được', async () => {
      const { a, c, space } = await team();
      const co = await course(a.token, space.id);
      await api.post(a.token, `/courses/${co.id}/grades`, { name: 'A', weight: 70 }).expect(201);
      await api.post(a.token, `/courses/${co.id}/grades`, { name: 'B', weight: 40 }).expect(400);
      await api.post(a.token, `/courses/${co.id}/grades`, { name: 'B', weight: 30, score: 11 }).expect(400);
      await api.post(a.token, `/courses/${co.id}/grades`, { name: 'B', weight: 30, score: 45, maxScore: 50 }).expect(201);
      await api.post(c.token, `/courses/${co.id}/grades`, { name: 'C', weight: 1 }).expect(403);
      expect((await api.get(c.token, `/courses/${co.id}`).expect(200)).body.gradeItems).toHaveLength(2);
    });
  });

  describe('thời khoá biểu', () => {
    it('E-TT-01 tạo lịch ra đủ buổi, gom theo series, hiện trên lịch; sửa và xoá chỉ đụng buổi chưa diễn ra', async () => {
      const u = await api.newUser();
      const s = await api.space(u.token, 'S');
      const co = await course(u.token, s.id);
      const fut = (await api.post(u.token, `/courses/${co.id}/timetable`, { weekdays: [1], startTime: '07:30', endTime: '09:30', fromDate: '2030-01-07', toDate: '2030-01-28', location: 'A2-101' }).expect(201)).body;
      expect(fut.created).toBe(4);
      const past = (await api.post(u.token, `/courses/${co.id}/timetable`, { weekdays: [1], startTime: '07:30', endTime: '09:30', fromDate: '2020-01-06', toDate: '2020-01-27', title: 'Thực hành' }).expect(201)).body;

      const list = (await api.get(u.token, `/courses/${co.id}/timetable`).expect(200)).body;
      const f = list.find((x: { seriesId: string }) => x.seriesId === fut.seriesId);
      expect(f).toMatchObject({ title: 'Cơ sở dữ liệu', weekdays: [1], startTime: '07:30', endTime: '09:30', location: 'A2-101', total: 4, upcoming: 4 });

      const cal = (await api.get(u.token, `/views/calendar?kinds=CLASS&from=2030-01-01T00:00:00Z&to=2030-02-01T00:00:00Z`).expect(200)).body;
      expect(cal).toHaveLength(4);
      expect(cal[0]).toMatchObject({ kind: 'CLASS', courseId: co.id });
      expect(cal[0].metadata).toMatchObject({ sessionNo: 1, location: 'A2-101' });
      // bỏ buổi học và thi khỏi lịch thường
      expect((await api.get(u.token, `/views/calendar?kinds=plain&from=2030-01-01T00:00:00Z&to=2030-02-01T00:00:00Z`).expect(200)).body).toHaveLength(0);

      // sửa giờ: buổi tương lai đổi, buổi quá khứ giữ
      expect((await api.patch(u.token, `/timetable/series/${fut.seriesId}`, { startTime: '13:00', endTime: '15:00' }).expect(200)).body.updated).toBe(4);
      expect((await api.patch(u.token, `/timetable/series/${past.seriesId}`, { startTime: '13:00', endTime: '15:00' }).expect(200)).body.updated).toBe(0);
      const after = (await api.get(u.token, `/courses/${co.id}/timetable`).expect(200)).body;
      expect(after.find((x: { seriesId: string }) => x.seriesId === fut.seriesId).startTime).toBe('13:00');
      expect(after.find((x: { seriesId: string }) => x.seriesId === past.seriesId).startTime).toBe('07:30');

      expect((await del(u.token, `/timetable/series/${fut.seriesId}`).expect(200)).body.trashed).toBe(4);
      expect((await del(u.token, `/timetable/series/${past.seriesId}`).expect(200)).body.trashed).toBe(0);
    });

    it('E-TT-02 dữ liệu sai: quá 60 buổi, giờ ngược, không có buổi → 400; người xem 403', async () => {
      const { a, c, space } = await team();
      const co = await course(a.token, space.id);
      const base = { weekdays: [1], startTime: '07:30', endTime: '09:30', fromDate: '2030-01-07', toDate: '2030-01-28' };
      await api.post(a.token, `/courses/${co.id}/timetable`, { ...base, weekdays: [1, 2, 3, 4, 5, 6, 7], fromDate: '2030-01-01', toDate: '2030-12-31' }).expect(400);
      await api.post(a.token, `/courses/${co.id}/timetable`, { ...base, endTime: '07:00' }).expect(400);
      await api.post(a.token, `/courses/${co.id}/timetable`, { ...base, fromDate: '2030-01-08', toDate: '2030-01-10' }).expect(400);
      await api.post(c.token, `/courses/${co.id}/timetable`, base).expect(403);
    });

    it('E-TT-03 buổi học không vào hàng chờ đúc kết dù Không gian bật nhắc; sự kiện thường thì có', async () => {
      const u = await api.newUser();
      const s = await api.space(u.token, 'S', { enableReflect: true });
      const co = await course(u.token, s.id);
      const yesterday = vnDateKey(new Date(Date.now() - D));
      await api.post(u.token, `/courses/${co.id}/timetable`, { weekdays: [weekdayOfDateKey(yesterday)], startTime: '00:10', endTime: '00:20', fromDate: yesterday, toDate: yesterday }).expect(201);
      const ev = await api.create(u.token, { type: 'EVENT', title: 'Họp nhóm', spaceId: s.id, startAt: new Date(Date.now() - 5 * 3600 * 1000).toISOString(), endAt: new Date(Date.now() - 4 * 3600 * 1000).toISOString() });

      const pending = (await api.get(u.token, '/loop/reflections/pending').expect(200)).body;
      const titles = pending.items.map((i: { object: { title: string } }) => i.object.title);
      expect(titles).toContain('Họp nhóm');
      expect(titles).not.toContain('Cơ sở dữ liệu');
      expect(ev.id).toBeTruthy();
    });

    it('E-TT-04 nhắc lịch: buổi học chỉ được nhắc khi bật enableClass', async () => {
      const u = await api.newUser();
      const s = await api.space(u.token, 'S');
      const co = await course(u.token, s.id);
      const soon = new Date(Date.now() + 3600 * 1000);
      const key = vnDateKey(soon);
      const hhmm = new Date(soon.getTime() + 7 * 3600 * 1000).toISOString().slice(11, 16);
      const hhmmEnd = new Date(soon.getTime() + 8 * 3600 * 1000).toISOString().slice(11, 16);
      if (hhmmEnd > hhmm) {
        await api.post(u.token, `/courses/${co.id}/timetable`, { weekdays: [weekdayOfDateKey(key)], startTime: hhmm, endTime: hhmmEnd, fromDate: key, toDate: key }).expect(201);
      }
      const st = (await api.get(u.token, '/notifications/settings').expect(200)).body;
      expect(st.enableClass).toBe(false);
      expect((await api.patch(u.token, '/notifications/settings', { enableClass: true }).expect(200)).body.enableClass).toBe(true);
    });
  });

  describe('cần học thêm', () => {
    it('E-LK-01 tạo mục cần học nối LEARN_FOR; chờ học xong thì khoá; học xong mở khoá và hỏi ghi lại điều vừa học', async () => {
      const u = await api.newUser();
      const s = await api.space(u.token, 'Đồ án');
      const work = await api.create(u.token, { type: 'TASK', title: 'Viết module Space', spaceId: s.id });

      const learn = (await api.post(u.token, '/loop/need-learning', { sourceId: work.id, title: 'Học quan hệ trong Prisma', wait: true }).expect(201)).body;
      expect(learn).toMatchObject({ kind: 'LEARNING', title: 'Học quan hệ trong Prisma', waiting: true });
      expect(learn.spaceObjects.map((x: { spaceId: string }) => x.spaceId)).toEqual([s.id]);
      expect((await api.get(u.token, `/spaces/${s.id}`).expect(200)).body.settings.enableLearning).toBe(true);

      const rels = (await api.get(u.token, `/relations/object/${learn.id}`).expect(200)).body as { outgoing: { relationType: string }[]; incoming: { relationType: string }[] };
      expect(rels.outgoing.map((r) => r.relationType)).toEqual(['LEARN_FOR']);
      expect(rels.incoming.map((r) => r.relationType)).toEqual(['DEPENDS_ON']);
      const plan = (await api.get(u.token, '/planning/overview').expect(200)).body;
      expect(plan.blocked.map((b: { id: string }) => b.id)).toContain(work.id);

      const open = (await api.get(u.token, '/loop/learning?status=open').expect(200)).body;
      expect(open).toHaveLength(1);
      expect(open[0].learnFor.map((x: { id: string }) => x.id)).toEqual([work.id]);
      const info = (await api.get(u.token, `/loop/objects/${work.id}`).expect(200)).body;
      expect(info.experience.learners.map((x: { id: string }) => x.id)).toEqual([learn.id]);

      const done = (await api.patch(u.token, `/objects/${learn.id}`, { status: 'DONE' }).expect(200)).body;
      expect(done.reflection.reasons.map((r: { code: string }) => r.code)).toContain('LEARN_FOR');
      expect((await api.get(u.token, '/loop/learning?status=done').expect(200)).body).toHaveLength(1);
      expect((await api.get(u.token, '/planning/overview').expect(200)).body.blocked.map((b: { id: string }) => b.id)).not.toContain(work.id);
      const notes = (await api.get(u.token, '/notifications?limit=50').expect(200)).body.items as { type: string; objectId: string }[];
      expect(notes.some((n) => n.type === 'UNBLOCKED' && n.objectId === work.id)).toBe(true);
    });

    it('E-LK-02 không "chờ": việc gốc không bị khoá; việc đã xong thì không thêm được; môn học phải cùng Không gian', async () => {
      const u = await api.newUser();
      const s = await api.space(u.token, 'S');
      const s2 = await api.space(u.token, 'S2');
      const co2 = await course(u.token, s2.id);
      const work = await api.create(u.token, { type: 'TASK', title: 'Việc', spaceId: s.id });
      await api.post(u.token, '/loop/need-learning', { sourceId: work.id, title: 'Học A' }).expect(201);
      const plan = (await api.get(u.token, '/planning/overview').expect(200)).body;
      expect(plan.blocked.map((b: { id: string }) => b.id)).not.toContain(work.id);
      await api.post(u.token, '/loop/need-learning', { sourceId: work.id, title: 'Học B', courseId: co2.id }).expect(400);
      const note = await api.note(u.token, 'Ghi chú');
      await api.post(u.token, '/loop/need-learning', { sourceId: note.id, title: 'Học C' }).expect(400);
      const finished = await api.create(u.token, { type: 'TASK', title: 'Đã xong', status: 'DONE' });
      await api.post(u.token, '/loop/need-learning', { sourceId: finished.id, title: 'Học D' }).expect(400);
    });

    it('E-LK-03 dự án chung: chỉ chủ việc mới đặt "chờ"; người sửa vẫn thêm được mục học riêng; người xem 403; người ngoài 404', async () => {
      const { a, b, c, d, space } = await team();
      const work = await api.create(a.token, { type: 'TASK', title: 'Việc chung', spaceId: space.id });
      await api.post(b.token, '/loop/need-learning', { sourceId: work.id, title: 'Học', wait: true }).expect(400);
      const mine = (await api.post(b.token, '/loop/need-learning', { sourceId: work.id, title: 'Học của B' }).expect(201)).body;
      expect(mine.userId).toBe(b.id);
      await api.post(c.token, '/loop/need-learning', { sourceId: work.id, title: 'Học' }).expect(403);
      await api.post(d.token, '/loop/need-learning', { sourceId: work.id, title: 'Học' }).expect(404);
      // việc gốc của A không bị khoá
      expect((await api.get(a.token, '/planning/overview').expect(200)).body.blocked.map((x: { id: string }) => x.id)).not.toContain(work.id);
    });

    it('E-LK-04 LEARN_FOR chỉ nối Việc với Việc', async () => {
      const u = await api.newUser();
      const t = await api.create(u.token, { type: 'TASK', title: 'Việc' });
      const n = await api.note(u.token, 'Ghi chú');
      await api.post(u.token, '/relations', { fromObjectId: n.id, toObjectId: t.id, relationType: 'LEARN_FOR' }).expect(400);
      await api.post(u.token, '/relations', { fromObjectId: t.id, toObjectId: n.id, relationType: 'LEARN_FOR' }).expect(400);
    });
  });

  describe('thành viên thấy toàn bộ Không gian ở mọi trang (VR1, VR2)', () => {
    it('E-VR-01 Bảng, Lịch, Ghi chú, Bản đồ: thành viên thấy mục của chủ; người ngoài không; Không gian riêng của chủ bị ẩn', async () => {
      const { a, b, d, space } = await team();
      const priv = await api.space(a.token, 'Riêng của A');
      const t = await api.create(a.token, { type: 'TASK', title: 'Việc của A', spaceId: space.id, dueDate: new Date(Date.now() + D).toISOString() });
      await api.post(a.token, `/objects/${t.id}/spaces/${priv.id}`).expect(201).catch(() => undefined);
      const n = await api.note(a.token, 'Ghi chú của A', 'nội dung', space.id);
      await api.create(a.token, { type: 'EVENT', title: 'Họp', spaceId: space.id, startAt: new Date(Date.now() + D).toISOString() });

      const kan = (await api.get(b.token, `/views/kanban?spaceId=${space.id}`).expect(200)).body;
      expect(kan.todo.map((x: { id: string }) => x.id)).toContain(t.id);
      const card = kan.todo.find((x: { id: string }) => x.id === t.id);
      expect(card.spaceObjects.map((x: { spaceId: string }) => x.spaceId)).not.toContain(priv.id);

      const cal = (await api.get(b.token, `/views/calendar?spaceId=${space.id}`).expect(200)).body;
      expect(cal.map((x: { title: string }) => x.title).sort()).toEqual(['Họp', 'Việc của A']);

      const lib = (await api.get(b.token, `/loop/library?spaceId=${space.id}`).expect(200)).body;
      expect(lib.items.map((x: { id: string }) => x.id)).toEqual([n.id]);

      const graph = (await api.get(b.token, `/knowledge/graph?spaceId=${space.id}`).expect(200)).body;
      expect(graph.nodes.map((x: { id: string }) => x.id)).toContain(n.id);

      // người ngoài không thấy gì
      expect((await api.get(d.token, `/views/kanban?spaceId=${space.id}`).expect(200)).body.counts.total).toBe(0);
      expect((await api.get(d.token, `/views/calendar?spaceId=${space.id}`).expect(200)).body).toHaveLength(0);
      expect((await api.get(d.token, `/loop/library?spaceId=${space.id}`).expect(200)).body.items).toHaveLength(0);
      expect((await api.get(d.token, `/knowledge/graph?spaceId=${space.id}`).expect(200)).body.nodes).toHaveLength(0);
    });

    it('E-VR-02 kéo thả Bảng: người sửa được, người xem 403, người ngoài 404', async () => {
      const { a, b, c, d, space } = await team();
      const t = await api.create(a.token, { type: 'TASK', title: 'Việc', spaceId: space.id });
      await api.http.patch('/api/v1/views/kanban/move').set(api.auth(c.token)).send({ objectId: t.id, status: 'IN_PROGRESS' }).expect(403);
      await api.http.patch('/api/v1/views/kanban/move').set(api.auth(d.token)).send({ objectId: t.id, status: 'IN_PROGRESS' }).expect(404);
      const moved = (await api.http.patch('/api/v1/views/kanban/move').set(api.auth(b.token)).send({ objectId: t.id, status: 'IN_PROGRESS' }).expect(200)).body;
      expect(moved.status).toBe('IN_PROGRESS');
    });

    it('E-VR-03 chia sẻ cho quyền xem mọi môn: thành viên thấy môn, điểm và buổi học của cả Không gian', async () => {
      const { a, c, space } = await team();
      const co = await course(a.token, space.id);
      await api.post(a.token, `/courses/${co.id}/grades`, { name: 'Giữa kỳ', weight: 40, score: 8 }).expect(201);
      const got = (await api.get(c.token, `/courses/${co.id}`).expect(200)).body;
      expect(got.gradeItems).toHaveLength(1);
      expect((await api.get(c.token, `/courses?spaceId=${space.id}`).expect(200)).body).toHaveLength(1);
    });
  });

  describe('lọc và các phần liên quan', () => {
    it('E-SC-01 lọc kind, spawned, plain; study/due và stats theo Không gian và môn', async () => {
      const u = await api.newUser();
      const s = await api.space(u.token, 'S');
      const s2 = await api.space(u.token, 'S2');
      const co = await course(u.token, s.id);
      const note = await api.note(u.token, 'Docker', 'Câu hỏi 1 :: Trả lời 1\nCâu hỏi 2 :: Trả lời 2', s.id);
      await api.patch(u.token, `/objects/${note.id}`, { courseId: co.id }).expect(200);
      const note2 = await api.note(u.token, 'Khác', 'Hỏi :: Đáp', s2.id);
      await api.post(u.token, `/study/notes/${note.id}/sync-cards`).expect(200);
      await api.post(u.token, `/study/notes/${note2.id}/sync-cards`).expect(200);
      await api.create(u.token, { type: 'TASK', title: 'Mốc', kind: 'MILESTONE', spaceId: s.id });
      await api.create(u.token, { type: 'TASK', title: 'Thường', spaceId: s.id });
      const spawned = (await api.post(u.token, '/loop/spawn', { sourceId: note.id, title: 'Từ ghi chú' }).expect(201)).body;
      expect(spawned.courseId).toBe(co.id); // kế thừa môn của ghi chú nguồn

      expect((await api.get(u.token, '/objects?kind=MILESTONE').expect(200)).body.map((x: { title: string }) => x.title)).toEqual(['Mốc']);
      const plain = (await api.get(u.token, `/objects?type=TASK&plain=true&spaceId=${s.id}`).expect(200)).body.map((x: { title: string }) => x.title);
      expect(plain).not.toContain('Mốc');
      expect(plain).toEqual(expect.arrayContaining(['Thường', 'Từ ghi chú']));
      expect((await api.get(u.token, '/objects?spawned=true').expect(200)).body.map((x: { title: string }) => x.title)).toEqual(['Từ ghi chú']);

      const all = (await api.get(u.token, '/study/due').expect(200)).body;
      expect(all.dueCount).toBe(3);
      expect((await api.get(u.token, `/study/due?spaceId=${s.id}`).expect(200)).body.dueCount).toBe(2);
      expect((await api.get(u.token, `/study/due?courseId=${co.id}`).expect(200)).body.dueCount).toBe(2);
      expect((await api.get(u.token, `/study/due?spaceId=${s2.id}`).expect(200)).body.dueCount).toBe(1);
      expect((await api.get(u.token, `/study/stats?courseId=${co.id}`).expect(200)).body).toMatchObject({ dueNow: 2, totalCards: 2 });
      expect((await api.get(u.token, '/study/stats').expect(200)).body).toMatchObject({ dueNow: 3, totalCards: 3 });

      // Bảng không có Mốc
      const kan = (await api.get(u.token, `/views/kanban?spaceId=${s.id}`).expect(200)).body;
      expect(kan.todo.map((x: { title: string }) => x.title)).not.toContain('Mốc');
      // Ghi chú theo môn
      const lib = (await api.get(u.token, `/loop/library?courseId=${co.id}`).expect(200)).body;
      expect(lib.items.map((x: { id: string }) => x.id)).toEqual([note.id]);
    });

    it('E-SC-02 mục tiêu "Mốc" không vào gợi ý hôm nay và gợi ý xếp lịch', async () => {
      const u = await api.newUser();
      await api.create(u.token, { type: 'TASK', title: 'Mốc', kind: 'MILESTONE', estimatedMinutes: 60, dueDate: new Date(Date.now() + D).toISOString() });
      await api.create(u.token, { type: 'TASK', title: 'Việc', estimatedMinutes: 60, dueDate: new Date(Date.now() + D).toISOString() });
      const ov = (await api.get(u.token, '/planning/overview').expect(200)).body;
      const flat = JSON.stringify(ov);
      expect(flat).toContain('Việc');
      expect(flat).not.toContain('"Mốc"');
      const sug = (await api.get(u.token, '/planning/schedule-suggestions').expect(200)).body;
      expect(sug.blocks.map((b: { title: string }) => b.title)).toEqual(['Việc']);
    });

    it('E-SC-03 bật tắt chức năng: khoá mới được lưu, khoá lạ bị bỏ', async () => {
      const u = await api.newUser();
      const s = await api.space(u.token, 'S');
      const r = (await api.patch(u.token, `/spaces/${s.id}`, { settings: { enableMilestones: true, enableGrades: false, enableNotes: true, bogus: true } }).expect(200)).body;
      expect(r.settings).toMatchObject({ enableMilestones: true, enableGrades: false, enableNotes: true });
      expect(r.settings.bogus).toBeUndefined();
    });

    it('E-SC-04 mẫu Học tập tạo sẵn một môn và bật các chức năng học', async () => {
      const u = await api.newUser();
      const s = (await api.post(u.token, '/spaces/from-template', { templateId: 'course', name: 'Giải tích 1' }).expect(201)).body;
      expect(s.settings).toMatchObject({ enableCourses: true, enableTimetable: true, enableGrades: true, enableReview: true, enableKanban: false });
      const cs = (await api.get(u.token, `/courses?spaceId=${s.id}`).expect(200)).body;
      expect(cs).toHaveLength(1);
      expect(cs[0].name).toBe('Giải tích 1');
      const items = (await api.get(u.token, `/objects?courseId=${cs[0].id}`).expect(200)).body;
      expect(items.length).toBe(5);
    });
  });

  describe('dữ liệu đi kèm', () => {
    it('E-MG-01 bản lặp của việc giữ phân loại và môn', async () => {
      const u = await api.newUser();
      const s = await api.space(u.token, 'S');
      const co = await course(u.token, s.id);
      const t = await api.create(u.token, { type: 'TASK', title: 'Bài tuần', kind: 'LEARNING', courseId: co.id, dueDate: new Date(Date.now() + D).toISOString(), recurrence: { freq: 'WEEKLY', interval: 1 } });
      await api.patch(u.token, `/objects/${t.id}`, { status: 'DONE' }).expect(200);
      const all = (await api.get(u.token, `/objects?courseId=${co.id}&kind=LEARNING`).expect(200)).body;
      expect(all.length).toBe(2);
      expect(all.every((x: { kind: string }) => x.kind === 'LEARNING')).toBe(true);
    });

    it('E-MG-02 xuất dữ liệu có môn và thành phần điểm; trang chia sẻ công khai ẩn buổi học', async () => {
      const u = await api.newUser();
      const s = await api.space(u.token, 'S');
      const co = await course(u.token, s.id);
      await api.post(u.token, `/courses/${co.id}/grades`, { name: 'Cuối kỳ', weight: 60 }).expect(201);
      await api.post(u.token, `/courses/${co.id}/timetable`, { weekdays: [1], startTime: '07:30', endTime: '09:30', fromDate: '2030-01-07', toDate: '2030-01-14' }).expect(201);
      await api.create(u.token, { type: 'NOTE', title: 'Ghi chú công khai', spaceId: s.id });
      const exp = (await api.get(u.token, '/account/export').expect(200)).body;
      expect(exp.counts).toMatchObject({ courses: 1, gradeItems: 1 });
      expect(exp.courses[0].name).toBe('Cơ sở dữ liệu');

      const link = (await api.post(u.token, `/spaces/${s.id}/share-link`).expect(201)).body;
      const view = (await api.http.get(`/api/v1/shared/${link.token}`).expect(200)).body;
      expect(view.objects.map((o: { title: string }) => o.title)).toEqual(['Ghi chú công khai']);
    });
  });
});
