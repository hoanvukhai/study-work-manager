import { INestApplication } from '@nestjs/common';
import { createApp, makeApi, D } from './loop-helpers';

type U = { token: string; id: string; email: string };

describe('Không gian, công cụ bật/tắt, Cần học, Mốc (e2e)', () => {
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

  /** Chủ A có Không gian chung với B (EDITOR) và C (VIEWER); D là người ngoài. */
  async function team() {
    const [a, b, c, d] = [await api.newUser('own'), await api.newUser('edt'), await api.newUser('vwr'), await api.newUser('out')];
    const space = await api.space(a.token, 'Dự án nhóm');
    const invite = async (u: U, role: 'EDITOR' | 'VIEWER') => {
      const r = (await api.post(a.token, `/spaces/${space.id}/invites`, { email: u.email, role }).expect(201)).body;
      await api.post(u.token, '/invites/accept', { token: tokenOf(r.url) }).expect(200);
    };
    await invite(b, 'EDITOR');
    await invite(c, 'VIEWER');
    return { a, b, c, d, space };
  }

  describe('phân loại mục', () => {
    it('E-CO-07 phân loại chỉ dùng cho Việc; giá trị cũ CLASS/EXAM không còn; chuyển loại thì xoá kind', async () => {
      const u = await api.newUser();
      await api.post(u.token, '/objects', { type: 'EVENT', title: 'Buổi', startAt: new Date().toISOString(), kind: 'CLASS' }).expect(400);
      await api.post(u.token, '/objects', { type: 'EVENT', title: 'Thi', startAt: new Date().toISOString(), kind: 'EXAM' }).expect(400);
      await api.post(u.token, '/objects', { type: 'NOTE', title: 'Ghi chú', kind: 'LEARNING' }).expect(400);
      await api.post(u.token, '/objects', { type: 'EVENT', title: 'Họp', startAt: new Date().toISOString(), kind: 'MILESTONE' }).expect(400);
      const m = await api.create(u.token, { type: 'TASK', title: 'Mốc 1', kind: 'MILESTONE' });
      expect(m.kind).toBe('MILESTONE');
      const conv = (await api.patch(u.token, `/objects/${m.id}/convert-type`, { targetType: 'NOTE' }).expect(200)).body;
      expect(conv.kind).toBeNull();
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

    it('E-LK-02 không "chờ": việc gốc không bị khoá; nguồn là ghi chú hoặc việc đã xong thì không thêm được', async () => {
      const u = await api.newUser();
      const s = await api.space(u.token, 'S');
      const work = await api.create(u.token, { type: 'TASK', title: 'Việc', spaceId: s.id });
      await api.post(u.token, '/loop/need-learning', { sourceId: work.id, title: 'Học A' }).expect(201);
      const plan = (await api.get(u.token, '/planning/overview').expect(200)).body;
      expect(plan.blocked.map((b: { id: string }) => b.id)).not.toContain(work.id);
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

  });

  describe('lọc và các phần liên quan', () => {
    it('E-SC-01 lọc kind, spawned, plain; study/due và stats theo Không gian', async () => {
      const u = await api.newUser();
      const s = await api.space(u.token, 'S');
      const s2 = await api.space(u.token, 'S2');
      const note = await api.note(u.token, 'Docker', 'Câu hỏi 1 :: Trả lời 1\nCâu hỏi 2 :: Trả lời 2', s.id);
      const note2 = await api.note(u.token, 'Khác', 'Hỏi :: Đáp', s2.id);
      await api.post(u.token, `/study/notes/${note.id}/sync-cards`).expect(200);
      await api.post(u.token, `/study/notes/${note2.id}/sync-cards`).expect(200);
      await api.create(u.token, { type: 'TASK', title: 'Mốc', kind: 'MILESTONE', spaceId: s.id });
      await api.create(u.token, { type: 'TASK', title: 'Thường', spaceId: s.id });
      await api.post(u.token, '/loop/spawn', { sourceId: note.id, title: 'Từ ghi chú' }).expect(201);

      expect((await api.get(u.token, '/objects?kind=MILESTONE').expect(200)).body.map((x: { title: string }) => x.title)).toEqual(['Mốc']);
      const plain = (await api.get(u.token, `/objects?type=TASK&plain=true&spaceId=${s.id}`).expect(200)).body.map((x: { title: string }) => x.title);
      expect(plain).not.toContain('Mốc');
      expect(plain).toEqual(expect.arrayContaining(['Thường', 'Từ ghi chú']));
      expect((await api.get(u.token, '/objects?spawned=true').expect(200)).body.map((x: { title: string }) => x.title)).toEqual(['Từ ghi chú']);

      expect((await api.get(u.token, '/study/due').expect(200)).body.dueCount).toBe(3);
      expect((await api.get(u.token, `/study/due?spaceId=${s.id}`).expect(200)).body.dueCount).toBe(2);
      expect((await api.get(u.token, `/study/due?spaceId=${s2.id}`).expect(200)).body.dueCount).toBe(1);
      expect((await api.get(u.token, `/study/stats?spaceId=${s.id}`).expect(200)).body).toMatchObject({ dueNow: 2, totalCards: 2 });
      expect((await api.get(u.token, '/study/stats').expect(200)).body).toMatchObject({ dueNow: 3, totalCards: 3 });

      // Bảng không có Mốc
      const kan = (await api.get(u.token, `/views/kanban?spaceId=${s.id}`).expect(200)).body;
      expect(kan.todo.map((x: { title: string }) => x.title)).not.toContain('Mốc');
      // Ghi chú theo Không gian
      const lib = (await api.get(u.token, `/loop/library?spaceId=${s.id}`).expect(200)).body;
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

    it('E-SC-03 bật tắt công cụ: khoá mới được lưu, khoá lạ và khoá trường học cũ bị bỏ', async () => {
      const u = await api.newUser();
      const s = await api.space(u.token, 'S');
      const r = (await api.patch(u.token, `/spaces/${s.id}`, { settings: { enableMilestones: true, enableLearning: false, enableNotes: true, enableGrades: true, enableCourses: true, bogus: true } }).expect(200)).body;
      expect(r.settings).toMatchObject({ enableMilestones: true, enableLearning: false, enableNotes: true });
      expect(r.settings.bogus).toBeUndefined();
      expect(r.settings.enableGrades).toBeUndefined();
      expect(r.settings.enableCourses).toBeUndefined();
    });

    it('E-SC-04 tạo từ mẫu: danh sách mẫu kèm công cụ; chọn công cụ lúc tạo thì ghi đè mẫu', async () => {
      const u = await api.newUser();
      const tpls = (await api.get(u.token, '/spaces/templates').expect(200)).body as { id: string; settings: Record<string, boolean> }[];
      expect(tpls.map((t) => t.id).sort()).toEqual(['freelance', 'project', 'skill']);
      expect(tpls.find((t) => t.id === 'skill')?.settings).toMatchObject({ enableReview: true, enableLearning: true });

      const plain = (await api.post(u.token, '/spaces/from-template', { templateId: 'skill', name: 'Học Docker' }).expect(201)).body;
      expect(plain.settings).toMatchObject({ enableKanban: true, enableCalendar: false, enableReview: true, enableLearning: true });
      const custom = (await api.post(u.token, '/spaces/from-template', { templateId: 'skill', name: 'Học Go', settings: { enableCalendar: true, enableLearning: false } }).expect(201)).body;
      expect(custom.settings).toMatchObject({ enableCalendar: true, enableLearning: false, enableReview: true, enableKanban: true });
      await api.post(u.token, '/spaces/from-template', { templateId: 'course', name: 'x' }).expect(404);
    });
  });

  describe('dữ liệu đi kèm', () => {
    it('E-MG-01 bản lặp của việc giữ phân loại', async () => {
      const u = await api.newUser();
      const s = await api.space(u.token, 'S');
      const t = await api.create(u.token, { type: 'TASK', title: 'Bài tuần', kind: 'LEARNING', spaceId: s.id, dueDate: new Date(Date.now() + D).toISOString(), recurrence: { freq: 'WEEKLY', interval: 1 } });
      await api.patch(u.token, `/objects/${t.id}`, { status: 'DONE' }).expect(200);
      const all = (await api.get(u.token, '/objects?kind=LEARNING').expect(200)).body;
      expect(all.length).toBe(2);
      expect(all.every((x: { kind: string }) => x.kind === 'LEARNING')).toBe(true);
    });

    it('E-MG-02 xuất dữ liệu không còn môn/điểm; trang chia sẻ công khai hiện ghi chú', async () => {
      const u = await api.newUser();
      const s = await api.space(u.token, 'S');
      await api.create(u.token, { type: 'NOTE', title: 'Ghi chú công khai', spaceId: s.id });
      const exp = (await api.get(u.token, '/account/export').expect(200)).body;
      expect(exp.counts).toMatchObject({ spaces: 1, objects: 1 });
      expect(exp.counts.courses).toBeUndefined();
      expect(exp.courses).toBeUndefined();
      expect(exp.gradeItems).toBeUndefined();

      const link = (await api.post(u.token, `/spaces/${s.id}/share-link`).expect(201)).body;
      const view = (await api.http.get(`/api/v1/shared/${link.token}`).expect(200)).body;
      expect(view.objects.map((o: { title: string }) => o.title)).toEqual(['Ghi chú công khai']);
    });
  });
});
