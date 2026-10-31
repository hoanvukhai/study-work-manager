import { INestApplication } from '@nestjs/common';
import { PrismaService } from '../src/prisma/prisma.service';
import { createApp, D, H, makeApi } from './loop-helpers';

describe('Vòng Tri–Hành — Áp dụng: tạo việc từ ghi chú (e2e)', () => {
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

  const spawn = (t: string, body: object) => api.post(t, '/loop/spawn', body);

  it('E-SP-01 tạo việc: vào đúng các Không gian của ghi chú, liên kết "Sinh từ" mang đoạn trích', async () => {
    const u = await api.newUser();
    const s1 = await api.space(u.token, 'KG 1');
    const s2 = await api.space(u.token, 'KG 2');
    const n = await api.note(u.token, 'Docker cơ bản', 'Lộ trình', s1.id);
    await api.post(u.token, `/objects/${n.id}/spaces/${s2.id}`).expect(201);

    const task = (await spawn(u.token, { sourceId: n.id, excerpt: '- [ ]  Viết Dockerfile   cho backend', priority: 'HIGH', estimatedMinutes: 120 }).expect(201)).body;
    expect(task.title).toBe('Viết Dockerfile cho backend');
    expect(task.type).toBe('TASK');
    expect(task.priority).toBe('HIGH');
    expect(task.estimatedMinutes).toBe(120);
    expect(task.spawnedFrom).toMatchObject({ sourceId: n.id, label: '- [ ] Viết Dockerfile cho backend' });
    const placements = await prisma.spaceObject.findMany({ where: { objectId: task.id } });
    expect(placements.map((p) => p.spaceId).sort()).toEqual([s1.id, s2.id].sort());
    const link = await prisma.objectRelation.findFirst({ where: { fromObjectId: task.id, toObjectId: n.id, relationType: 'SPAWNED_FROM' } });
    expect(link?.label).toBe('- [ ] Viết Dockerfile cho backend');
  });

  it('E-SP-01b spaceIds rỗng → Hộp nhận; tiêu đề tự nhập thắng đoạn trích; nguồn là Tài liệu', async () => {
    const u = await api.newUser();
    const s = await api.space(u.token, 'KG');
    const n = await api.note(u.token, 'Ghi chú', 'x', s.id);
    const inbox = (await spawn(u.token, { sourceId: n.id, title: 'Tên riêng', excerpt: 'dòng khác', spaceIds: [] }).expect(201)).body;
    expect(inbox.title).toBe('Tên riêng');
    expect(await prisma.spaceObject.count({ where: { objectId: inbox.id } })).toBe(0);
    const ref = await api.create(u.token, { type: 'REFERENCE', title: 'Bài báo', url: 'https://example.com/a' });
    const fromRef = (await spawn(u.token, { sourceId: ref.id, title: 'Đọc bài báo' }).expect(201)).body;
    expect(fromRef.spawnedFrom.sourceId).toBe(ref.id);
  });

  it('E-SP-02 sự kiện thiếu giờ bắt đầu → 400; có giờ → tạo được', async () => {
    const u = await api.newUser();
    const n = await api.note(u.token, 'Ghi chú');
    const r = await spawn(u.token, { sourceId: n.id, type: 'EVENT', title: 'Họp nhóm' }).expect(400);
    expect(r.body.message).toBe('Sự kiện bắt buộc phải có thời gian bắt đầu');
    const ev = (await spawn(u.token, { sourceId: n.id, type: 'EVENT', title: 'Họp nhóm', startAt: new Date(Date.now() + D).toISOString() }).expect(201)).body;
    expect(ev.type).toBe('EVENT');
  });

  it('E-SP-03 nguồn sai loại / ở Thùng rác / thiếu tên', async () => {
    const u = await api.newUser();
    const task = await api.create(u.token, { type: 'TASK', title: 'Một việc' });
    let r = await spawn(u.token, { sourceId: task.id, title: 'x' }).expect(400);
    expect(r.body.message).toBe('Chỉ tạo việc từ Ghi chú hoặc Tài liệu');
    const n = await api.note(u.token, 'Sẽ vào rác');
    r = await spawn(u.token, { sourceId: n.id, excerpt: '   ' }).expect(400);
    expect(r.body.message).toBe('Hãy nhập tên việc');
    await api.patch(u.token, `/objects/${n.id}/lifecycle`, { action: 'TRASH' }).expect(200);
    r = await spawn(u.token, { sourceId: n.id, title: 'x' }).expect(400);
    expect(r.body.message).toBe('Chỉ tạo việc từ Ghi chú/Tài liệu đang hoạt động');
    await spawn(u.token, { sourceId: '11111111-1111-4111-8111-111111111111', title: 'x' }).expect(404);
  });

  it('E-SP-04 ma trận loại liên kết, nguyên văn thông báo', async () => {
    const u = await api.newUser();
    const n1 = await api.note(u.token, 'N1');
    const n2 = await api.note(u.token, 'N2');
    const task = await api.create(u.token, { type: 'TASK', title: 'T' });
    const ev = await api.create(u.token, { type: 'EVENT', title: 'E', startAt: new Date().toISOString() });
    const rel = (from: string, to: string, relationType: string) => api.post(u.token, '/relations', { fromObjectId: from, toObjectId: to, relationType });

    let r = await rel(n1.id, n2.id, 'SPAWNED_FROM').expect(400);
    expect(r.body.message).toBe('Liên kết «Sinh từ» chỉ nối từ Việc/Sự kiện tới Ghi chú/Tài liệu');
    r = await rel(task.id, ev.id, 'SPAWNED_FROM').expect(400);
    expect(r.body.message).toBe('Liên kết «Sinh từ» chỉ nối từ Việc/Sự kiện tới Ghi chú/Tài liệu');
    r = await rel(task.id, n1.id, 'LEARNED_FROM').expect(400);
    expect(r.body.message).toBe('Liên kết «Rút ra từ» chỉ nối từ Ghi chú tới Việc/Sự kiện/Tài liệu');
    r = await rel(n1.id, n2.id, 'LEARNED_FROM').expect(400);
    expect(r.body.message).toBe('Liên kết «Rút ra từ» chỉ nối từ Ghi chú tới Việc/Sự kiện/Tài liệu');

    const ok1 = await rel(ev.id, n1.id, 'SPAWNED_FROM').expect(201);
    expect(ok1.body.relationType).toBe('SPAWNED_FROM');
    await rel(n1.id, task.id, 'LEARNED_FROM').expect(201);
    // nhãn tay (A4 sẽ dùng) và giới hạn 300 ký tự
    const labeled = await api.post(u.token, '/relations', { fromObjectId: task.id, toObjectId: n2.id, relationType: 'SPAWNED_FROM', label: '  Từ mục 2  ' }).expect(201);
    expect(labeled.body.label).toBe('Từ mục 2');
    await api.post(u.token, '/relations', { fromObjectId: task.id, toObjectId: n1.id, relationType: 'SPAWNED_FROM', label: 'x'.repeat(301) }).expect(400);
    // enum cũ vẫn dùng bình thường
    await rel(task.id, n2.id, 'RELATES_TO').expect(201);
  });

  it('E-SP-05 tiến độ áp dụng: việc huỷ không tính, sự kiện đã qua tính là xong', async () => {
    const u = await api.newUser();
    const n = await api.note(u.token, 'Lộ trình', '- [ ] a\n- [ ] b\n- [ ] c\n- [ ] d');
    const mk = async (title: string) => (await spawn(u.token, { sourceId: n.id, title }).expect(201)).body;
    const a = await mk('a');
    const b = await mk('b');
    const c = await mk('c');
    await api.patch(u.token, `/objects/${a.id}`, { status: 'DONE' }).expect(200);
    await api.patch(u.token, `/objects/${b.id}`, { status: 'CANCELLED' }).expect(200);
    await spawn(u.token, { sourceId: n.id, type: 'EVENT', title: 'đã qua', startAt: new Date(Date.now() - 3 * H).toISOString(), endAt: new Date(Date.now() - 2 * H).toISOString() }).expect(201);
    const info = (await api.get(u.token, `/loop/objects/${n.id}`).expect(200)).body;
    expect(info.knowledge.applied).toEqual({ done: 2, total: 3 }); // a xong + sự kiện qua; c chưa; b huỷ bị bỏ
    expect(info.knowledge.spawned).toHaveLength(4);
    expect(info.knowledge.spawned.some((s: { object: { id: string } }) => s.object.id === c.id)).toBe(true);
    expect(info.knowledge.lessonCount).toBe(0);
    expect(info.experience).toBeUndefined();
  });

  it('E-SP-06 huy hiệu theo Không gian: pending / lessons / applied; Không gian lạ → 404', async () => {
    const u = await api.newUser();
    const s = await api.space(u.token, 'Học Docker', { enableReflect: true });
    const n = await api.note(u.token, 'Docker', 'x', s.id);
    const t1 = (await spawn(u.token, { sourceId: n.id, title: 'Việc 1' }).expect(201)).body;
    const t2 = (await spawn(u.token, { sourceId: n.id, title: 'Việc 2' }).expect(201)).body;
    await api.patch(u.token, `/objects/${t1.id}`, { status: 'DONE' }).expect(200);
    await api.patch(u.token, `/objects/${t2.id}`, { status: 'DONE' }).expect(200);
    await api.post(u.token, '/loop/reflections', { objectId: t1.id, kind: 'APPEND_SOURCE', noteId: n.id, content: 'Bài học 1' }).expect(201);

    const badges = (await api.get(u.token, `/loop/badges?spaceId=${s.id}`).expect(200)).body.items;
    expect(badges[t1.id]).toBeUndefined();
    expect(badges[t2.id]).toEqual({ pending: true });
    expect(badges[n.id]).toEqual({ lessons: 1, applied: { done: 2, total: 2 } });

    const other = await api.newUser();
    await api.get(other.token, `/loop/badges?spaceId=${s.id}`).expect(404);
    await api.get(u.token, '/loop/badges').expect(400);
  });

  it('E-SP-09 đổi loại một việc đã sinh từ ghi chú → gỡ liên kết không còn hợp lệ, reflectPref về AUTO', async () => {
    const u = await api.newUser();
    const n = await api.note(u.token, 'Nguồn');
    const task = (await spawn(u.token, { sourceId: n.id, title: 'Sẽ thành ghi chú', reflectPref: 'ALWAYS' }).expect(201)).body;
    expect(task.reflectPref).toBe('ALWAYS');
    const res = (await api.patch(u.token, `/objects/${task.id}/convert-type`, { targetType: 'NOTE' }).expect(200)).body;
    expect(res.removedLoopLinks).toBe(1);
    expect(res.reflectPref).toBe('AUTO');
    expect(await prisma.objectRelation.count({ where: { fromObjectId: task.id, relationType: 'SPAWNED_FROM' } })).toBe(0);
    // chuyển Việc → Sự kiện vẫn hợp lệ nên giữ liên kết
    const t2 = (await spawn(u.token, { sourceId: n.id, title: 'Việc 2' }).expect(201)).body;
    const res2 = (await api.patch(u.token, `/objects/${t2.id}/convert-type`, { targetType: 'EVENT' }).expect(200)).body;
    expect(res2.removedLoopLinks).toBe(0);
  });

  it('E-SP-10 tiêu đề lấy từ đoạn trích theo luật (gạch đầu dòng, [[ ]], tiêu đề markdown)', async () => {
    const u = await api.newUser();
    const n = await api.note(u.token, 'Nguồn');
    const a = (await spawn(u.token, { sourceId: n.id, excerpt: '- [ ] **Viết** test' }).expect(201)).body;
    expect(a.title).toBe('**Viết** test');
    const b = (await spawn(u.token, { sourceId: n.id, excerpt: '1. [[JWT]] là gì\ndòng hai' }).expect(201)).body;
    expect(b.title).toBe('JWT là gì');
    const c = (await spawn(u.token, { sourceId: n.id, excerpt: '### Bước 2: Làm bài tập' }).expect(201)).body;
    expect(c.title).toBe('Bước 2: Làm bài tập');
  });

  it('E-SP-11 cách ly: người khác không tạo việc từ ghi chú của mình', async () => {
    const a = await api.newUser();
    const b = await api.newUser();
    const n = await api.note(a.token, 'Của A');
    await spawn(b.token, { sourceId: n.id, title: 'x' }).expect(404);
    await api.get(b.token, `/loop/objects/${n.id}`).expect(404);
  });

  it('E-ST-01 ôn nhanh: GET /study/due?noteIds= chỉ trả thẻ của ghi chú đó; hiện trong thông tin việc sắp hạn', async () => {
    const u = await api.newUser();
    const n1 = await api.note(u.token, 'Ghi chú 1', 'Q1 :: A1');
    const n2 = await api.note(u.token, 'Ghi chú 2', 'Q2 :: A2');
    await api.post(u.token, `/study/notes/${n1.id}/sync-cards`).expect(200);
    await api.post(u.token, `/study/notes/${n2.id}/sync-cards`).expect(200);

    const all = (await api.get(u.token, '/study/due').expect(200)).body;
    expect(all.cards).toHaveLength(2);
    const only = (await api.get(u.token, `/study/due?noteIds=${n1.id}`).expect(200)).body;
    expect(only.cards.map((c: { front: string }) => c.front)).toEqual(['Q1']);
    const stranger = await api.newUser();
    const none = (await api.get(stranger.token, `/study/due?noteIds=${n1.id}`).expect(200)).body;
    expect(none.cards).toHaveLength(0);
    await api.get(u.token, '/study/due?noteIds=khong-phai-uuid').expect(400);

    const task = (await spawn(u.token, { sourceId: n1.id, title: 'Việc sắp hạn', dueDate: new Date(Date.now() + 2 * D).toISOString() }).expect(201)).body;
    const info = (await api.get(u.token, `/loop/objects/${task.id}`).expect(200)).body;
    expect(info.experience.quickReview).toEqual({ noteIds: [n1.id], dueCards: 1, firstNoteTitle: 'Ghi chú 1' });
    const far = (await spawn(u.token, { sourceId: n1.id, title: 'Việc xa', dueDate: new Date(Date.now() + 10 * D).toISOString() }).expect(201)).body;
    expect((await api.get(u.token, `/loop/objects/${far.id}`).expect(200)).body.experience.quickReview).toBeNull();
  });

  it('E-TP-01 mẫu "Học một kỹ năng mới": ghi chú lộ trình, 3 việc sinh từ ghi chú, phụ thuộc nối tiếp, bật nhắc đúc kết', async () => {
    const u = await api.newUser();
    const list = (await api.get(u.token, '/spaces/templates').expect(200)).body;
    expect(list.map((t: { id: string }) => t.id)).toContain('skill');
    const sp = (await api.post(u.token, '/spaces/from-template', { templateId: 'skill' }).expect(201)).body;
    expect(sp.settings).toMatchObject({ enableReflect: true, enableCalendar: false });
    const items = await prisma.object.findMany({ where: { spaceObjects: { some: { spaceId: sp.id } } } });
    expect(items.filter((i) => i.type === 'NOTE')).toHaveLength(1);
    expect(items.filter((i) => i.type === 'TASK')).toHaveLength(3);
    const roadmap = items.find((i) => i.type === 'NOTE')!;
    const spawned = await prisma.objectRelation.findMany({ where: { toObjectId: roadmap.id, relationType: 'SPAWNED_FROM' } });
    expect(spawned).toHaveLength(3);
    expect(spawned.every((r) => r.label?.startsWith('- [ ] Bước'))).toBe(true);
    expect(await prisma.objectRelation.count({ where: { relationType: 'DEPENDS_ON', fromObject: { spaceObjects: { some: { spaceId: sp.id } } } } })).toBe(2);
    // các mẫu cũ cũng bật nhắc đúc kết
    const course = (await api.post(u.token, '/spaces/from-template', { templateId: 'course' }).expect(201)).body;
    expect(course.settings.enableReflect).toBe(true);
  });
});
