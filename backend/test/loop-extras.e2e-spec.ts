import { INestApplication } from '@nestjs/common';
import { PrismaService } from '../src/prisma/prisma.service';
import { createApp, D, H, makeApi } from './loop-helpers';

describe('Mở rộng bậc A (e2e): A1 tạo việc hàng loạt · A2 Kho tri thức · A3 xuất Markdown · A4 nhãn liên kết · A7 Kanban giữ thứ tự · A8 thêm nhanh', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let api: ReturnType<typeof makeApi>;

  beforeAll(async () => {
    app = await createApp();
    prisma = app.get(PrismaService);
    api = makeApi(app);
  });
  afterAll(async () => {
    await app.close();
  });

  const reflect = (t: string, body: object) => api.post(t, '/loop/reflections', body);

  describe('A1 — tạo việc hàng loạt từ các dòng - [ ]', () => {
    it('E-SP-07 tạo 3 việc trong một lần, có nối tiếp phụ thuộc, vào đúng Không gian của ghi chú', async () => {
      const u = await api.newUser();
      const s = await api.space(u.token, 'Học Docker');
      const n = await api.note(u.token, 'Lộ trình', '- [ ] Bước 1\n- [ ] Bước 2\n- [ ] Bước 3', s.id);
      const res = (
        await api
          .post(u.token, '/loop/spawn/batch', {
            sourceId: n.id,
            items: [{ excerpt: '- [ ] Bước 1' }, { excerpt: '- [ ] Bước 2' }, { excerpt: '- [ ] Bước 3', title: 'Bước 3 (đặt tên riêng)' }],
            chain: true,
            dueDate: new Date(Date.now() + 3 * D).toISOString(),
          })
          .expect(201)
      ).body;
      expect(res.created.map((c: { title: string }) => c.title)).toEqual(['Bước 1', 'Bước 2', 'Bước 3 (đặt tên riêng)']);
      const ids = res.created.map((c: { id: string }) => c.id);
      expect(await prisma.objectRelation.count({ where: { toObjectId: n.id, relationType: 'SPAWNED_FROM' } })).toBe(3);
      const deps = await prisma.objectRelation.findMany({ where: { relationType: 'DEPENDS_ON', fromObjectId: { in: ids } } });
      expect(deps.map((d) => [d.fromObjectId, d.toObjectId]).sort()).toEqual(
        [[ids[1], ids[0]], [ids[2], ids[1]]].sort(),
      );
      const placements = await prisma.spaceObject.findMany({ where: { objectId: { in: ids } } });
      expect(placements.every((p) => p.spaceId === s.id)).toBe(true);
      const info = (await api.get(u.token, `/loop/objects/${n.id}`).expect(200)).body;
      expect(info.knowledge.applied).toEqual({ done: 0, total: 3 });
    });

    it('một dòng không có tên → 400 và KHÔNG tạo gì (một transaction); quá 20 dòng / rỗng → 400; cách ly → 404', async () => {
      const u = await api.newUser();
      const n = await api.note(u.token, 'Nguồn');
      const before = await prisma.object.count({ where: { userId: u.id } });
      const r = await api.post(u.token, '/loop/spawn/batch', { sourceId: n.id, items: [{ excerpt: 'Dòng hợp lệ' }, { excerpt: '   ' }] }).expect(400);
      expect(r.body.message).toBe('Dòng 2 không có tên việc');
      expect(await prisma.object.count({ where: { userId: u.id } })).toBe(before);
      await api.post(u.token, '/loop/spawn/batch', { sourceId: n.id, items: [] }).expect(400);
      await api.post(u.token, '/loop/spawn/batch', { sourceId: n.id, items: Array.from({ length: 21 }, (_, i) => ({ excerpt: `Việc ${i}` })) }).expect(400);
      const other = await api.newUser();
      await api.post(other.token, '/loop/spawn/batch', { sourceId: n.id, items: [{ excerpt: 'x' }] }).expect(404);
    });
  });

  describe('A2 — Kho tri thức', () => {
    it('E-LB-01 trả ghi chú/tài liệu kèm số bài học, tiến độ áp dụng, thẻ ôn; trích đoạn bỏ mục bài học', async () => {
      const u = await api.newUser();
      const n = await api.note(u.token, 'Docker cơ bản', 'Docker đóng gói ứng dụng.\nImage là gì? :: Khuôn chỉ đọc.');
      await api.post(u.token, `/study/notes/${n.id}/sync-cards`).expect(200);
      const t = (await api.post(u.token, '/loop/spawn', { sourceId: n.id, title: 'Học image' }).expect(201)).body;
      await api.patch(u.token, `/objects/${t.id}`, { status: 'DONE' }).expect(200);
      await reflect(u.token, { objectId: t.id, kind: 'APPEND_SOURCE', noteId: n.id, content: 'Bài học riêng rất quan trọng' }).expect(201);
      await api.note(u.token, 'Ghi chú trống');

      const lib = (await api.get(u.token, '/loop/library').expect(200)).body;
      expect(lib.total).toBe(2);
      const item = lib.items.find((i: { id: string }) => i.id === n.id);
      expect(item).toMatchObject({ title: 'Docker cơ bản', lessons: 1, applied: { done: 1, total: 1 }, cards: { total: 1, due: 1 } });
      expect(item.excerpt).toContain('Docker đóng gói ứng dụng.');
      expect(item.excerpt).not.toContain('Bài học riêng');
      expect(item.lastLessonAt).toBeTruthy();
    });

    it('E-LB-02 lọc (has, type, search, spaceId) và sắp xếp', async () => {
      const u = await api.newUser();
      const s = await api.space(u.token, 'KG');
      const a = await api.note(u.token, 'Alpha', 'nội dung xyz', s.id);
      const b = await api.note(u.token, 'Bravo');
      const ref = await api.create(u.token, { type: 'REFERENCE', title: 'Tài liệu Charlie', url: 'https://example.com' });
      const t = await api.doneTask(u.token, 'Việc ghi bài học');
      await reflect(u.token, { objectId: t.id, kind: 'APPEND_OTHER', noteId: b.id, content: 'Bài học cho Bravo' }).expect(201);

      const ids = (r: { body: { items: { id: string }[] } }) => r.body.items.map((i) => i.id);
      expect(ids(await api.get(u.token, '/loop/library?has=lessons').expect(200))).toEqual([b.id]);
      expect(ids(await api.get(u.token, '/loop/library?type=REFERENCE').expect(200))).toEqual([ref.id]);
      expect(ids(await api.get(u.token, '/loop/library?search=xyz').expect(200))).toEqual([a.id]);
      expect(ids(await api.get(u.token, `/loop/library?spaceId=${s.id}`).expect(200))).toEqual([a.id]);
      const byTitle = ids(await api.get(u.token, '/loop/library?sort=title').expect(200));
      expect(byTitle.indexOf(a.id)).toBeLessThan(byTitle.indexOf(b.id));
      expect(ids(await api.get(u.token, '/loop/library?sort=lessons').expect(200))[0]).toBe(b.id);
      const page = (await api.get(u.token, '/loop/library?limit=1&offset=1&sort=title').expect(200)).body;
      expect(page.total).toBeGreaterThanOrEqual(3);
      expect(page.items).toHaveLength(1);
      await api.get(u.token, '/loop/library?sort=bad').expect(400);
    });

    it('E-LB-03 cách ly: không thấy kho của người khác; mục trong Thùng rác không hiện', async () => {
      const a = await api.newUser();
      const b = await api.newUser();
      const n = await api.note(a.token, 'Của A');
      const trashed = await api.note(a.token, 'Sẽ vào rác');
      await api.patch(a.token, `/objects/${trashed.id}/lifecycle`, { action: 'TRASH' }).expect(200);
      expect((await api.get(b.token, '/loop/library').expect(200)).body.total).toBe(0);
      const mine = (await api.get(a.token, '/loop/library').expect(200)).body;
      expect(mine.items.map((i: { id: string }) => i.id)).toEqual([n.id]);
    });
  });

  describe('A3 — xuất nhật ký bài học dạng Markdown', () => {
    it('E-RF-15 đúng định dạng, đúng tên tệp, ngày giờ VN', async () => {
      const u = await api.newUser();
      const t = await api.doneTask(u.token, 'Viết Dockerfile');
      const n = await api.note(u.token, 'Docker cơ bản');
      await reflect(u.token, { objectId: t.id, kind: 'APPEND_OTHER', noteId: n.id, content: 'Alpine nhẹ hơn.' }).expect(201);
      const sk = await api.doneTask(u.token, 'Bị bỏ qua');
      await reflect(u.token, { objectId: sk.id, kind: 'SKIPPED' }).expect(201);

      const res = await api.get(u.token, '/loop/reflections/export').expect(200);
      expect(res.headers['content-type']).toContain('text/markdown');
      expect(res.headers['content-disposition']).toMatch(/^attachment; filename="bai-hoc_\d{4}-\d{2}-\d{2}_\d{4}-\d{2}-\d{2}\.md"$/);
      const text = res.text;
      expect(text).toMatch(/^# Nhật ký bài học \(\d{2}\/\d{2}\/\d{4} – \d{2}\/\d{2}\/\d{4}\)/);
      expect(text).toMatch(/\n## \d{2}\/\d{2}\/\d{4}\n/);
      expect(text).toContain('### Từ việc: Viết Dockerfile → Ghi chú: Docker cơ bản');
      expect(text).toContain('Alpine nhẹ hơn.');
      expect(text).not.toContain('Bị bỏ qua'); // bản bỏ qua không có nội dung nên không xuất
      const empty = await api.get(u.token, '/loop/reflections/export?from=2020-01-01&to=2020-01-31').expect(200);
      expect(empty.text).toContain('_Không có bài học nào trong khoảng này._');
      await api.get(u.token, '/loop/reflections/export?from=abc').expect(400);
    });
  });

  describe('A4 — nhãn cho liên kết tạo tay', () => {
    it('E-RL-01 sửa, xoá nhãn; quá 300 ký tự → 400; liên kết của người khác → 404', async () => {
      const a = await api.newUser();
      const b = await api.newUser();
      const n1 = await api.note(a.token, 'N1');
      const n2 = await api.note(a.token, 'N2');
      const rel = (await api.post(a.token, '/relations', { fromObjectId: n1.id, toObjectId: n2.id, relationType: 'RELATES_TO' }).expect(201)).body;
      const set = (await api.patch(a.token, `/relations/${rel.id}`, { label: '  dùng công thức ở đây  ' }).expect(200)).body;
      expect(set.label).toBe('dùng công thức ở đây');
      const list = (await api.get(a.token, `/relations/object/${n1.id}`).expect(200)).body;
      expect(list.outgoing[0].label).toBe('dùng công thức ở đây');
      const cleared = (await api.patch(a.token, `/relations/${rel.id}`, { label: '' }).expect(200)).body;
      expect(cleared.label).toBeNull();
      const nulled = (await api.patch(a.token, `/relations/${rel.id}`, { label: null }).expect(200)).body;
      expect(nulled.label).toBeNull();
      await api.patch(a.token, `/relations/${rel.id}`, { label: 'x'.repeat(301) }).expect(400);
      await api.patch(b.token, `/relations/${rel.id}`, { label: 'xâm nhập' }).expect(404);
    });
  });

  describe('A7 — Kanban giữ thứ tự kéo thả', () => {
    const column = async (t: string, key: 'todo' | 'inProgress' | 'done') =>
      ((await api.get(t, '/views/kanban').expect(200)).body[key] as { id: string; title: string }[]).map((x) => x.title);
    const move = (t: string, body: object) => api.patch(t, '/views/kanban/move', body);

    it('E-KB-01 thả giữa hai thẻ giữ đúng thứ tự', async () => {
      const u = await api.newUser();
      const A = await api.create(u.token, { type: 'TASK', title: 'A' });
      const B = await api.create(u.token, { type: 'TASK', title: 'B' });
      const C = await api.create(u.token, { type: 'TASK', title: 'C' });
      await move(u.token, { objectId: A.id, status: 'TODO' }).expect(200); // cột có sẵn, không lân cận → rank 0
      const rB = (await move(u.token, { objectId: B.id, status: 'TODO', beforeId: A.id }).expect(200)).body;
      expect(rB.boardRank).toBeGreaterThan(0);
      const rC = (await move(u.token, { objectId: C.id, status: 'TODO', beforeId: A.id, afterId: B.id }).expect(200)).body;
      expect(rC.boardRank).toBeGreaterThan(0);
      expect(rC.boardRank).toBeLessThan(rB.boardRank);
      expect(await column(u.token, 'todo')).toEqual(['A', 'C', 'B']);
      // kéo B lên đầu
      await move(u.token, { objectId: B.id, status: 'TODO', afterId: A.id }).expect(200);
      expect(await column(u.token, 'todo')).toEqual(['B', 'A', 'C']);
    });

    it('E-KB-02 thẻ lân cận chưa có thứ hạng → hệ thống tự đánh số lại cả cột rồi chèn đúng chỗ', async () => {
      const u = await api.newUser();
      const mk = (title: string) => api.create(u.token, { type: 'TASK', title });
      const [P, Q, R] = [await mk('P'), await mk('Q'), await mk('R')];
      // Chưa ai có thứ hạng: hiển thị mặc định là mới nhất lên đầu → R, Q, P
      expect(await column(u.token, 'todo')).toEqual(['R', 'Q', 'P']);
      // Kéo P (đang cuối) lên giữa R (phía trên) và Q (phía dưới)
      const res = (await move(u.token, { objectId: P.id, status: 'TODO', beforeId: R.id, afterId: Q.id }).expect(200)).body;
      expect(res.boardRank).not.toBeNull();
      expect(await column(u.token, 'todo')).toEqual(['R', 'P', 'Q']);
    });

    it('E-KB-03 kéo sang cột Xong: đổi trạng thái, có completedAt và khung hỏi đúc kết như PATCH /objects', async () => {
      const u = await api.newUser();
      const t = await api.create(u.token, { type: 'TASK', title: 'Việc lớn', estimatedMinutes: 120 });
      const res = (await move(u.token, { objectId: t.id, status: 'DONE' }).expect(200)).body;
      expect(res.status).toBe('DONE');
      expect(res.completedAt).toBeTruthy();
      expect(res.reflection.prompt).toBe(true);
      expect(res.reflection.reasons[0].code).toBe('BIG');
      expect(await column(u.token, 'done')).toEqual(['Việc lớn']);
    });

    it('E-KB-04 lỗi: thẻ lân cận ở cột khác → 400; chính nó → 400; người khác → 404; không phải việc → 404', async () => {
      const a = await api.newUser();
      const b = await api.newUser();
      const x = await api.create(a.token, { type: 'TASK', title: 'X' });
      const y = await api.create(a.token, { type: 'TASK', title: 'Y', status: 'DONE' });
      await move(a.token, { objectId: x.id, status: 'TODO', beforeId: y.id }).expect(400);
      await move(a.token, { objectId: x.id, status: 'TODO', beforeId: x.id }).expect(400);
      await move(b.token, { objectId: x.id, status: 'TODO' }).expect(404);
      const note = await api.note(a.token, 'Ghi chú');
      await move(a.token, { objectId: note.id, status: 'TODO' }).expect(404);
      await move(a.token, { objectId: x.id, status: 'BAD' }).expect(400);
    });
  });

  describe('A8 — thêm nhanh bằng câu thường', () => {
    it('E-QA-01 xem trước rồi tạo: tiêu đề, hạn, ưu tiên, Không gian, ước lượng', async () => {
      const u = await api.newUser();
      const s = await api.space(u.token, 'Đồ án tốt nghiệp');
      const text = 'Nộp chương 2 mai 17h !cao @Đồ_án ~2h';
      const prev = (await api.post(u.token, '/planning/quick-add/preview', { text }).expect(200)).body;
      expect(prev).toMatchObject({ title: 'Nộp chương 2', priority: 'HIGH', spaceId: s.id, estimatedMinutes: 120 });
      expect(prev.recognized.time).toBe('17:00');
      expect(await prisma.object.count({ where: { userId: u.id } })).toBe(0); // xem trước không lưu

      const created = (await api.post(u.token, '/planning/quick-add', { text }).expect(201)).body;
      expect(created).toMatchObject({ type: 'TASK', title: 'Nộp chương 2', priority: 'HIGH', estimatedMinutes: 120 });
      expect(created.dueDate).toBe(prev.dueDate);
      const placements = await prisma.spaceObject.findMany({ where: { objectId: created.id } });
      expect(placements.map((p) => p.spaceId)).toEqual([s.id]);
    });

    it('E-QA-02 thiếu tiêu đề / rỗng / quá dài → 400; người khác không dùng được Không gian của mình', async () => {
      const u = await api.newUser();
      const r = await api.post(u.token, '/planning/quick-add', { text: 'mai 17h !cao' }).expect(400);
      expect(r.body.message).toBe('Hãy nhập tên việc (ngoài ngày, giờ, ưu tiên…)');
      await api.post(u.token, '/planning/quick-add', { text: '' }).expect(400);
      await api.post(u.token, '/planning/quick-add', { text: 'x'.repeat(501) }).expect(400);
      const owner = await api.newUser();
      await api.space(owner.token, 'Bí mật');
      const prev = (await api.post(u.token, '/planning/quick-add/preview', { text: 'a @Bí_mật' }).expect(200)).body;
      expect(prev.spaceId).toBeNull(); // không khớp Không gian của người khác
    });
  });
});
