import { INestApplication } from '@nestjs/common';
import { createApp, makeApi, D } from './helpers';


describe('Không gian, công cụ bật/tắt, Mốc, tách học – làm (e2e)', () => {
  let app: INestApplication;
  let api: ReturnType<typeof makeApi>;

  beforeAll(async () => {
    app = await createApp();
    api = makeApi(app);
  });
  afterAll(async () => {
    await app.close();
  });

  describe('phân loại mục', () => {
    it('E-CO-07 phân loại chỉ dùng cho Việc; giá trị cũ CLASS/EXAM không còn; không đổi loại được (QD-46)', async () => {
      const u = await api.newUser();
      await api.post(u.token, '/objects', { type: 'EVENT', title: 'Buổi', startAt: new Date().toISOString(), kind: 'CLASS' }).expect(400);
      await api.post(u.token, '/objects', { type: 'EVENT', title: 'Thi', startAt: new Date().toISOString(), kind: 'EXAM' }).expect(400);
      await api.post(u.token, '/objects', { type: 'NOTE', title: 'Ghi chú', kind: 'LEARNING' }).expect(400);
      await api.post(u.token, '/objects', { type: 'EVENT', title: 'Họp', startAt: new Date().toISOString(), kind: 'MILESTONE' }).expect(400);
      const m = await api.create(u.token, { type: 'TASK', title: 'Mốc 1', kind: 'MILESTONE' });
      expect(m.kind).toBe('MILESTONE');
      await api.patch(u.token, `/objects/${m.id}/convert-type`, { targetType: 'NOTE' }).expect(404);
    });
  });

  describe('đã gỡ liên kết tự động giữa học và làm', () => {
    it('E-LK-01 các đường dẫn /loop/* không còn (404)', async () => {
      const u = await api.newUser();
      for (const path of ['/loop/library', '/loop/learning', '/loop/badges', '/loop/reflections/pending', '/loop/reflections']) {
        await api.get(u.token, path).expect(404);
      }
      await api.post(u.token, '/loop/spawn', { sourceId: '11111111-1111-4111-8111-111111111111' }).expect(404);
      await api.post(u.token, '/loop/need-learning', { sourceId: '11111111-1111-4111-8111-111111111111', title: 'x' }).expect(404);
      await api.post(u.token, '/ai/lesson-draft', { objectId: '11111111-1111-4111-8111-111111111111' }).expect(404);
    });

    it('E-LK-02 ba loại liên kết cũ (SPAWNED_FROM, LEARNED_FROM, LEARN_FOR) không còn tạo được', async () => {
      const u = await api.newUser();
      const t = await api.create(u.token, { type: 'TASK', title: 'Việc' });
      const n = await api.note(u.token, 'Ghi chú');
      for (const relationType of ['SPAWNED_FROM', 'LEARNED_FROM', 'LEARN_FOR']) {
        await api.post(u.token, '/relations', { fromObjectId: t.id, toObjectId: n.id, relationType }).expect(400);
      }
      await api.post(u.token, '/relations', { fromObjectId: t.id, toObjectId: n.id, relationType: 'RELATES_TO' }).expect(201);
    });

    it('E-LK-03 xong việc không còn khung hỏi đúc kết; trường reflectPref và bộ lọc spawned bị từ chối', async () => {
      const u = await api.newUser();
      const t = await api.create(u.token, { type: 'TASK', title: 'Việc lớn', estimatedMinutes: 120 });
      const r = (await api.patch(u.token, `/objects/${t.id}`, { status: 'DONE' }).expect(200)).body;
      expect(r.reflection).toBeUndefined();
      await api.patch(u.token, `/objects/${t.id}`, { reflectPref: 'ALWAYS' }).expect(400);
      await api.post(u.token, '/objects', { type: 'TASK', title: 'x', reflectPref: 'ALWAYS' }).expect(400);
      await api.get(u.token, '/objects?spawned=true').expect(400);
    });

    it('E-LK-04 khoá enableReflect/enableLearning/enableKanban bị bỏ', async () => {
      const u = await api.newUser();
      const s = await api.space(u.token, 'S');
      const sp = (await api.patch(u.token, `/spaces/${s.id}`, { settings: { enableReflect: true, enableLearning: true, enableKanban: true, enableMilestones: true } }).expect(200)).body;
      expect(sp.settings.enableReflect).toBeUndefined();
      expect(sp.settings.enableLearning).toBeUndefined();
      expect(sp.settings.enableKanban).toBeUndefined();
      expect(sp.settings.enableMilestones).toBe(true);
    });
  });

  describe('kho ghi chú (/library)', () => {
    it('E-LB-01 liệt kê ghi chú kèm số thẻ; tìm kiếm, thẻ đến hạn, sắp xếp, phân trang; không có việc', async () => {
      const u = await api.newUser();
      const s = await api.space(u.token, 'S');
      const a = await api.note(u.token, 'Beta', 'Hỏi 1 :: Đáp 1\nHỏi 2 :: Đáp 2 xyz', s.id);
      const b = await api.note(u.token, 'Alpha', 'Không có thẻ');
      const src = (await api.post(u.token, '/objects', { type: 'NOTE', title: 'Tài liệu', url: 'https://example.com' }).expect(201)).body;
      await api.create(u.token, { type: 'TASK', title: 'Việc không vào kho' });
      await api.deck(u.token, 'Thẻ của Beta', [['Hỏi 1', 'Đáp 1'], ['Hỏi 2', 'Đáp 2 xyz']], { spaceId: s.id, noteId: a.id });

      const all = (await api.get(u.token, '/library').expect(200)).body;
      expect(all.total).toBe(3);
      const ids = (r: { body: { items: { id: string }[] } }) => r.body.items.map((x) => x.id);
      const itemA = all.items.find((x: { id: string }) => x.id === a.id);
      expect(itemA.cards).toEqual({ total: 2, due: 2 });
      expect(itemA.excerpt).toContain('Hỏi 1');
      expect(all.items.find((x: { id: string }) => x.id === b.id).cards).toEqual({ total: 0, due: 0 });
      expect(itemA.lessons).toBeUndefined();
      expect(itemA.applied).toBeUndefined();

      expect(ids(await api.get(u.token, '/library?type=NOTE').expect(200)).sort()).toEqual([a.id, b.id, src.id].sort());
      expect(ids(await api.get(u.token, '/library?search=xyz').expect(200))).toEqual([a.id]);
      expect(ids(await api.get(u.token, '/library?has=cards').expect(200))).toEqual([a.id]);
      expect(ids(await api.get(u.token, `/library?spaceId=${s.id}`).expect(200))).toEqual([a.id]);
      const byTitle = (await api.get(u.token, '/library?sort=title').expect(200)).body.items.map((x: { title: string }) => x.title);
      expect(byTitle).toEqual(['Alpha', 'Beta', 'Tài liệu']);
      const page = (await api.get(u.token, '/library?limit=1&offset=1&sort=title').expect(200)).body;
      expect(page.total).toBe(3);
      expect(page.items.map((x: { title: string }) => x.title)).toEqual(['Beta']);
      await api.get(u.token, '/library?sort=lessons').expect(400);
      await api.get(u.token, '/library?has=lessons').expect(400);
      await api.get(u.token, '/library?type=TASK').expect(400);
      // Thư viện đã gộp vào Ghi chú (QD-61): không còn loại Tài liệu
      await api.get(u.token, '/library?type=REFERENCE').expect(400);
    });

    it('E-LB-01c G-1 tìm không dấu; ghi chú kèm mục đã nối; lọc theo loại nối và theo một mục', async () => {
      const u = await api.newUser();
      const s = await api.space(u.token, 'S');
      const n1 = await api.note(u.token, 'Giáo trình Đại số', 'Chương một', s.id);
      const n2 = await api.note(u.token, 'Ghi chú họp', 'x', s.id);
      const n3 = await api.note(u.token, 'Ghi chú trơn', 'y', s.id);
      const task = await api.create(u.token, { type: 'TASK', title: 'Nộp bài', spaceId: s.id });
      const task2 = await api.create(u.token, { type: 'TASK', title: 'Việc khác', spaceId: s.id });
      const rel = (from: string, to: string) => api.post(u.token, '/relations', { fromObjectId: from, toObjectId: to, relationType: 'RELATES_TO' }).expect(201);
      await rel(n1.id, task.id);
      await rel(task.id, n2.id); // chiều ngược vẫn tính
      await rel(n2.id, task2.id);
      const ids = (r: { body: { items: { id: string }[] } }) => r.body.items.map((x) => x.id).sort();

      expect(ids(await api.get(u.token, `/library?search=${encodeURIComponent('giao trinh dai so')}`).expect(200))).toEqual([n1.id]);
      expect(ids(await api.get(u.token, `/library?search=${encodeURIComponent('CHUONG')}`).expect(200))).toEqual([n1.id]);
      expect(ids(await api.get(u.token, `/library?link=task`).expect(200))).toEqual([n1.id, n2.id].sort());
      expect(ids(await api.get(u.token, `/library?link=none`).expect(200))).toEqual([n3.id]);
      expect(ids(await api.get(u.token, `/library?link=deck`).expect(200))).toEqual([]);
      expect(ids(await api.get(u.token, `/library?linkedTo=${task.id}`).expect(200))).toEqual([n1.id, n2.id].sort());
      expect(ids(await api.get(u.token, `/library?linkedTo=${task2.id}`).expect(200))).toEqual([n2.id]);
      const all = (await api.get(u.token, '/library').expect(200)).body.items;
      expect(all.find((x: { id: string }) => x.id === n2.id)).toMatchObject({ linkCount: 2 });
      expect(all.find((x: { id: string }) => x.id === n1.id).links).toEqual([expect.objectContaining({ id: task.id, type: 'TASK', title: 'Nộp bài' })]);
      expect(all.find((x: { id: string }) => x.id === n3.id)).toMatchObject({ linkCount: 0, links: [] });
      await api.get(u.token, '/library?link=zzz').expect(400);
      await api.get(u.token, '/library?linkedTo=abc').expect(400);
    });

    it('E-LB-01b QD-61 ghi chú có nguồn: lọc theo nguồn video, liên kết; ghi chú không có nguồn thì loại nguồn rỗng; kiểu cũ REFERENCE bị từ chối (QD-84)', async () => {
      const u = await api.newUser();
      const s = await api.space(u.token, 'S');
      const video = (await api.post(u.token, '/objects', { type: 'NOTE', title: 'Bài giảng', url: 'https://www.youtube.com/watch?v=abc', spaceId: s.id }).expect(201)).body;
      const link = (await api.post(u.token, '/objects', { type: 'NOTE', title: 'Bài viết', url: 'https://example.com/a', spaceId: s.id }).expect(201)).body;
      await api.post(u.token, '/objects', { type: 'REFERENCE', title: 'Giáo trình', url: 'https://drive.google.com/file/d/abc/view', spaceId: s.id }).expect(400);
      const plain = await api.note(u.token, 'Ghi chú', 'x', s.id);

      const ids = (r: { body: { items: { id: string }[] } }) => r.body.items.map((x) => x.id).sort();
      expect(ids(await api.get(u.token, `/library?spaceId=${s.id}&kind=video`).expect(200))).toEqual([video.id]);
      expect(ids(await api.get(u.token, `/library?spaceId=${s.id}&kind=link`).expect(200))).toEqual([link.id]);
      const all = (await api.get(u.token, `/library?spaceId=${s.id}`).expect(200)).body.items;
      expect(all).toHaveLength(3);
      expect(all.find((x: { id: string }) => x.id === video.id)).toMatchObject({ type: 'NOTE', kind: 'video', url: 'https://www.youtube.com/watch?v=abc' });
      expect(all.find((x: { id: string }) => x.id === plain.id)).toMatchObject({ kind: null, url: null });
      expect(all[0].attachments).toBeUndefined();
      await api.get(u.token, '/library?kind=file').expect(400);
      await api.get(u.token, '/library?kind=other').expect(400);
    });

    it('E-LB-02 người khác không thấy ghi chú của mình; cần đăng nhập', async () => {
      const a = await api.newUser();
      const b = await api.newUser();
      await api.note(a.token, 'Riêng tư');
      expect((await api.get(b.token, '/library').expect(200)).body.total).toBe(0);
      expect((await api.get(a.token, '/library').expect(200)).body.total).toBe(1);
      await api.http.get('/api/v1/library').expect(401);
    });
  });

  describe('Không gian chỉ của chủ: người khác không thấy ở trang nào (22/11, bỏ mời thành viên)', () => {
    it('E-VR-01 Bảng, Lịch, Ghi chú, Bản đồ: chỉ chủ thấy mục; người khác không thấy gì', async () => {
      const a = await api.newUser('own');
      const d = await api.newUser('out');
      const space = await api.space(a.token, 'Dự án');
      const t = await api.create(a.token, { type: 'TASK', title: 'Việc của A', spaceId: space.id, dueDate: new Date(Date.now() + D).toISOString() });
      const n = await api.note(a.token, 'Ghi chú của A', 'nội dung', space.id);
      await api.create(a.token, { type: 'EVENT', title: 'Họp', spaceId: space.id, startAt: new Date(Date.now() + D).toISOString() });

      const kan = (await api.get(a.token, `/views/kanban?spaceId=${space.id}`).expect(200)).body;
      expect(kan.todo.map((x: { id: string }) => x.id)).toContain(t.id);
      const cal = (await api.get(a.token, `/views/calendar?spaceId=${space.id}`).expect(200)).body;
      expect(cal.map((x: { title: string }) => x.title).sort()).toEqual(['Họp', 'Việc của A']);
      const lib = (await api.get(a.token, `/library?spaceId=${space.id}`).expect(200)).body;
      expect(lib.items.map((x: { id: string }) => x.id)).toEqual([n.id]);
      const graph = (await api.get(a.token, `/knowledge/graph?spaceId=${space.id}`).expect(200)).body;
      expect(graph.nodes.map((x: { id: string }) => x.id)).toContain(n.id);

      expect((await api.get(d.token, `/views/kanban?spaceId=${space.id}`).expect(200)).body.counts.total).toBe(0);
      expect((await api.get(d.token, `/views/calendar?spaceId=${space.id}`).expect(200)).body).toHaveLength(0);
      expect((await api.get(d.token, `/library?spaceId=${space.id}`).expect(200)).body.items).toHaveLength(0);
      expect((await api.get(d.token, `/knowledge/graph?spaceId=${space.id}`).expect(200)).body.nodes).toHaveLength(0);
      await api.get(d.token, `/objects/${t.id}`).expect(404);
      await api.get(d.token, `/spaces/${space.id}`).expect(404);
    });

    it('E-VR-02 kéo thả Bảng: chủ được, người khác 404; các đường dẫn mời, thành viên, bình luận không còn', async () => {
      const a = await api.newUser('own');
      const d = await api.newUser('out');
      const space = await api.space(a.token, 'Dự án');
      const t = await api.create(a.token, { type: 'TASK', title: 'Việc', spaceId: space.id });
      await api.http.patch('/api/v1/views/kanban/move').set(api.auth(d.token)).send({ objectId: t.id, status: 'IN_PROGRESS' }).expect(404);
      const moved = (await api.http.patch('/api/v1/views/kanban/move').set(api.auth(a.token)).send({ objectId: t.id, status: 'IN_PROGRESS' }).expect(200)).body;
      expect(moved.status).toBe('IN_PROGRESS');
      await api.post(a.token, `/spaces/${space.id}/invites`, { email: 'x@test.local', role: 'VIEWER' }).expect(404);
      await api.get(a.token, `/spaces/${space.id}/members`).expect(404);
      await api.get(a.token, '/invites/mine').expect(404);
      await api.get(a.token, `/objects/${t.id}/comments`).expect(404);
      await api.patch(a.token, `/objects/${t.id}`, { assigneeId: d.id }).expect(400);
      await api.get(a.token, '/objects?assignedToMe=true').expect(400);
    });
  });

  describe('lọc và các phần liên quan', () => {
    it('E-SC-01 lọc kind, plain; study/due và stats theo Không gian', async () => {
      const u = await api.newUser();
      const s = await api.space(u.token, 'S');
      const s2 = await api.space(u.token, 'S2');
      const note = await api.note(u.token, 'Docker', 'Câu hỏi 1 :: Trả lời 1\nCâu hỏi 2 :: Trả lời 2', s.id);
      const note2 = await api.note(u.token, 'Khác', 'Hỏi :: Đáp', s2.id);
      await api.deck(u.token, 'Docker', [['Câu hỏi 1', 'Trả lời 1'], ['Câu hỏi 2', 'Trả lời 2']], { spaceId: s.id, noteId: note.id });
      await api.deck(u.token, 'Khác', [['Hỏi', 'Đáp']], { spaceId: s2.id, noteId: note2.id });
      await api.create(u.token, { type: 'TASK', title: 'Mốc', kind: 'MILESTONE', spaceId: s.id });
      await api.create(u.token, { type: 'TASK', title: 'Thường', spaceId: s.id });

      expect((await api.get(u.token, '/objects?kind=MILESTONE').expect(200)).body.map((x: { title: string }) => x.title)).toEqual(['Mốc']);
      const plain = (await api.get(u.token, `/objects?type=TASK&plain=true&spaceId=${s.id}`).expect(200)).body.map((x: { title: string }) => x.title);
      expect(plain).not.toContain('Mốc');
      expect(plain).toEqual(['Thường']);

      expect((await api.get(u.token, '/study/due').expect(200)).body.dueCount).toBe(3);
      expect((await api.get(u.token, `/study/due?spaceId=${s.id}`).expect(200)).body.dueCount).toBe(2);
      expect((await api.get(u.token, `/study/due?spaceId=${s2.id}`).expect(200)).body.dueCount).toBe(1);
      expect((await api.get(u.token, `/study/stats?spaceId=${s.id}`).expect(200)).body).toMatchObject({ dueNow: 2, totalCards: 2 });
      expect((await api.get(u.token, '/study/stats').expect(200)).body).toMatchObject({ dueNow: 3, totalCards: 3 });

      // Bảng không có Mốc
      const kan = (await api.get(u.token, `/views/kanban?spaceId=${s.id}`).expect(200)).body;
      expect(kan.todo.map((x: { title: string }) => x.title)).not.toContain('Mốc');
      // Ghi chú theo Không gian
      const lib = (await api.get(u.token, `/library?spaceId=${s.id}`).expect(200)).body;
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

    it('E-SC-03 bật tắt công cụ: khoá mới được lưu, khoá lạ và khoá cũ bị bỏ', async () => {
      const u = await api.newUser();
      const s = await api.space(u.token, 'S');
      const r = (await api.patch(u.token, `/spaces/${s.id}`, { settings: { enableMilestones: true, enableReview: true, enableNotes: true, enableGrades: true, enableCourses: true, bogus: true } }).expect(200)).body;
      expect(r.settings).toMatchObject({ enableMilestones: true, enableReview: true });
      expect(r.settings.enableNotes).toBeUndefined();
      expect(r.settings.bogus).toBeUndefined();
      expect(r.settings.enableGrades).toBeUndefined();
      expect(r.settings.enableCourses).toBeUndefined();
    });

    it('E-SC-04 tạo từ mẫu: danh sách mẫu kèm công cụ; chọn công cụ lúc tạo thì ghi đè mẫu', async () => {
      const u = await api.newUser();
      const tpls = (await api.get(u.token, '/spaces/templates').expect(200)).body as { id: string; settings: Record<string, boolean> }[];
      expect(tpls.map((t) => t.id).sort()).toEqual(['freelance', 'project', 'skill']);
      expect(tpls.find((t) => t.id === 'skill')?.settings).toMatchObject({ enableReview: true });

      const plain = (await api.post(u.token, '/spaces/from-template', { templateId: 'skill', name: 'Học Docker' }).expect(201)).body;
      expect(plain.settings).toMatchObject({ enableProgress: true, enableReview: true, enableFocus: true });
      const custom = (await api.post(u.token, '/spaces/from-template', { templateId: 'skill', name: 'Học Go', settings: { enableFocus: false, enableReview: false } }).expect(201)).body;
      expect(custom.settings).toMatchObject({ enableFocus: false, enableReview: false, enableProgress: true });
      await api.post(u.token, '/spaces/from-template', { templateId: 'course', name: 'x' }).expect(404);
    });

    it('E-SC-05 danh sách việc kèm mốc chứa việc; mốc vào thùng rác thì thôi kèm (24/11)', async () => {
      const u = await api.newUser();
      const s = await api.space(u.token, 'S', { enableMilestones: true });
      const m = await api.create(u.token, { type: 'TASK', title: 'Mốc giữa kỳ', kind: 'MILESTONE', spaceId: s.id });
      const a = await api.create(u.token, { type: 'TASK', title: 'Việc A', spaceId: s.id });
      await api.create(u.token, { type: 'TASK', title: 'Việc B', spaceId: s.id });
      await api.post(u.token, '/relations', { fromObjectId: m.id, toObjectId: a.id, relationType: 'PARENT_OF' }).expect(201);
      type Row = { title: string; milestone: { id: string; title: string } | null };
      const list = async () => (await api.get(u.token, `/objects?type=TASK&plain=true&spaceId=${s.id}`).expect(200)).body as Row[];
      expect((await list()).find((x) => x.title === 'Việc A')?.milestone).toEqual({ id: m.id, title: 'Mốc giữa kỳ' });
      expect((await list()).find((x) => x.title === 'Việc B')?.milestone).toBeNull();
      // Mốc không mang mốc của chính nó
      const ms = (await api.get(u.token, `/objects?kind=MILESTONE&spaceId=${s.id}`).expect(200)).body as Row[];
      expect(ms[0].milestone).toBeNull();
      await api.patch(u.token, `/objects/${m.id}/lifecycle`, { action: 'TRASH' }).expect(200);
      expect((await list()).find((x) => x.title === 'Việc A')?.milestone).toBeNull();
    });

    it('E-SC-07 ngày bắt đầu của việc (24/11): tạo, sửa được; sau hạn → 400 (cả khi tạo, khi dời hạn lên trước ngày bắt đầu); bỏ được', async () => {
      const u = await api.newUser();
      const due = new Date(Date.now() + 5 * D);
      const start = new Date(Date.now() + 2 * D);
      const t = await api.create(u.token, { type: 'TASK', title: 'Viết chương 3', startAt: start.toISOString(), dueDate: due.toISOString() });
      expect(new Date(t.startAt).getTime()).toBe(start.getTime());
      await api.post(u.token, '/objects', { type: 'TASK', title: 'Ngược', startAt: due.toISOString(), dueDate: start.toISOString() }).expect(400);
      // Dời hạn lên trước ngày bắt đầu → 400; dời cả hai thì được
      await api.patch(u.token, `/objects/${t.id}`, { dueDate: new Date(Date.now() + D).toISOString() }).expect(400);
      await api.patch(u.token, `/objects/${t.id}`, { startAt: new Date(Date.now() + 3 * D).toISOString(), dueDate: new Date(Date.now() + 6 * D).toISOString() }).expect(200);
      await api.patch(u.token, `/objects/${t.id}`, { startAt: new Date(Date.now() + 7 * D).toISOString() }).expect(400);
      expect((await api.patch(u.token, `/objects/${t.id}`, { startAt: null }).expect(200)).body.startAt).toBeNull();
      // Lịch không coi việc có ngày bắt đầu là sự kiện: vẫn là việc, theo hạn
      const cal = (await api.get(u.token, `/views/calendar?from=${new Date(Date.now() - D).toISOString()}&to=${new Date(Date.now() + 10 * D).toISOString()}`).expect(200)).body as { id: string; type: string }[];
      expect(cal.find((x) => x.id === t.id)?.type).toBe('TASK');
    });

    it('E-SC-06 đặt mốc cho việc bằng một lần gọi (24/11): gắn, đổi mốc, gỡ; mốc ở Không gian khác → 400; mốc lạ, người khác → 404; mốc không gắn vào mốc', async () => {
      const u = await api.newUser();
      const s = await api.space(u.token, 'S', { enableMilestones: true });
      const s2 = await api.space(u.token, 'S2', { enableMilestones: true });
      const m1 = await api.create(u.token, { type: 'TASK', title: 'Mốc 1', kind: 'MILESTONE', spaceId: s.id });
      const m2 = await api.create(u.token, { type: 'TASK', title: 'Mốc 2', kind: 'MILESTONE', spaceId: s.id });
      const far = await api.create(u.token, { type: 'TASK', title: 'Mốc xa', kind: 'MILESTONE', spaceId: s2.id });
      const t = await api.create(u.token, { type: 'TASK', title: 'Việc', spaceId: s.id });
      const put = (id: string, body: object, token = u.token) => api.http.put(`/api/v1/objects/${id}/milestone`).set(api.auth(token)).send(body);
      const msOf = async () =>
        ((await api.get(u.token, `/objects?type=TASK&plain=true&spaceId=${s.id}`).expect(200)).body as { id: string; milestone: { id: string } | null }[]).find((x) => x.id === t.id)?.milestone?.id ?? null;

      expect((await put(t.id, { milestoneId: m1.id }).expect(200)).body.milestone).toEqual({ id: m1.id, title: 'Mốc 1' });
      expect(await msOf()).toBe(m1.id);
      await put(t.id, { milestoneId: m2.id }).expect(200);
      expect(await msOf()).toBe(m2.id);
      expect((await api.get(u.token, `/relations/object/${m1.id}`).expect(200)).body.outgoing ?? []).toHaveLength(0);
      await put(t.id, { milestoneId: null }).expect(200);
      expect(await msOf()).toBeNull();
      await put(t.id, { milestoneId: far.id }).expect(400);
      await put(t.id, { milestoneId: '11111111-1111-4111-8111-111111111111' }).expect(404);
      await put(m1.id, { milestoneId: m2.id }).expect(400);
      const o = await api.newUser();
      await put(t.id, { milestoneId: m1.id }, o.token).expect(404);
    });
  });

  describe('dữ liệu đi kèm', () => {
    it('E-MG-01 bản lặp của việc giữ phân loại; LEARNING cũ bị từ chối (QD-84)', async () => {
      const u = await api.newUser();
      const s = await api.space(u.token, 'S');
      await api.post(u.token, '/objects', { type: 'TASK', title: 'Cũ', kind: 'LEARNING', spaceId: s.id }).expect(400);
      const t = await api.create(u.token, { type: 'TASK', title: 'Bài tuần', kind: 'MILESTONE', spaceId: s.id, dueDate: new Date(Date.now() + D).toISOString(), recurrence: { freq: 'WEEKLY', interval: 1 } });
      await api.patch(u.token, `/objects/${t.id}`, { status: 'DONE' }).expect(200);
      const all = (await api.get(u.token, '/objects?kind=MILESTONE').expect(200)).body;
      expect(all.length).toBe(2);
      expect(all.every((x: { kind: string }) => x.kind === 'MILESTONE')).toBe(true);
    });

    it('E-MG-02 xuất dữ liệu không còn môn/điểm; trang chia sẻ công khai hiện ghi chú', async () => {
      const u = await api.newUser();
      const s = await api.space(u.token, 'S');
      await api.create(u.token, { type: 'NOTE', title: 'Ghi chú công khai', spaceId: s.id });
      const exp = (await api.get(u.token, '/account/export').expect(200)).body;
      // 2 Không gian: «Không gian của tôi» tạo sẵn khi đăng ký và «S»
      expect(exp.counts).toMatchObject({ spaces: 2, objects: 1 });
      expect(exp.counts.courses).toBeUndefined();
      expect(exp.courses).toBeUndefined();
      expect(exp.gradeItems).toBeUndefined();

      const link = (await api.post(u.token, `/spaces/${s.id}/share-link`).expect(201)).body;
      const view = (await api.http.get(`/api/v1/shared/${link.token}`).expect(200)).body;
      expect(view.objects.map((o: { title: string }) => o.title)).toEqual(['Ghi chú công khai']);
    });
  });
});
