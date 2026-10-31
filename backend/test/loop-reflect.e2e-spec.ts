import { INestApplication } from '@nestjs/common';
import { PrismaService } from '../src/prisma/prisma.service';
import { createApp, D, H, makeApi } from './loop-helpers';

describe('Vòng Tri–Hành — Đúc kết (e2e)', () => {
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

  /** Tạo ghi chú nguồn rồi sinh một việc từ nó. */
  async function spawned(t: string, noteTitle = 'Docker cơ bản', desc = 'Lý thuyết', taskExcerpt = '- [ ] Viết Dockerfile') {
    const n = await api.note(t, noteTitle, desc);
    const task = (await api.post(t, '/loop/spawn', { sourceId: n.id, excerpt: taskExcerpt }).expect(201)).body;
    return { n, task };
  }

  it('E-RF-01 việc 90 phút xong → có khung hỏi, lý do BIG, gợi ý ghi chú mới', async () => {
    const u = await api.newUser();
    const task = await api.create(u.token, { type: 'TASK', title: 'Việc lớn', estimatedMinutes: 90 });
    const res = (await api.patch(u.token, `/objects/${task.id}`, { status: 'DONE' }).expect(200)).body;
    expect(res.reflection.prompt).toBe(true);
    expect(res.reflection.reasons[0]).toMatchObject({ code: 'BIG', text: 'Việc lớn (ước lượng 1 giờ 30 phút)' });
    expect(res.reflection.suggestion).toEqual({ kind: 'NEW_NOTE', newNoteTitle: 'Bài học: Việc lớn' });
  });

  it('E-RF-02 việc 15 phút không liên kết → không có khung hỏi', async () => {
    const u = await api.newUser();
    const task = await api.create(u.token, { type: 'TASK', title: 'Việc nhỏ', estimatedMinutes: 15 });
    const res = (await api.patch(u.token, `/objects/${task.id}`, { status: 'DONE' }).expect(200)).body;
    expect(res.reflection).toBeUndefined();
  });

  it('E-RF-03 ghi vào ghi chú gốc: đúng định dạng, sinh thẻ ôn, có liên kết Rút ra từ', async () => {
    const u = await api.newUser();
    const { n, task } = await spawned(u.token);
    const done = (await api.patch(u.token, `/objects/${task.id}`, { status: 'DONE' }).expect(200)).body;
    expect(done.reflection.reasons[0].text).toBe('Sinh ra từ ghi chú «Docker cơ bản»');
    expect(done.reflection.suggestion).toMatchObject({ kind: 'APPEND_SOURCE', noteId: n.id });

    const res = (
      await reflect(u.token, {
        objectId: task.id,
        kind: 'APPEND_SOURCE',
        noteId: n.id,
        content: 'Alpine nhẹ hơn.\nVì sao dùng alpine? :: Image nhỏ, build nhanh.',
        source: 'PROMPT',
      }).expect(201)
    ).body;
    expect(res.cards).toEqual({ created: 1, updated: 0, removed: 0 });
    expect(res.links.created).toBe(1);
    expect(res.note).toEqual({ id: n.id, title: 'Docker cơ bản', created: false });
    expect(res.reflection.kind).toBe('APPEND_SOURCE');

    const after = (await api.get(u.token, `/objects/${n.id}`).expect(200)).body;
    expect(after.description).toMatch(/^Lý thuyết\n\n## Bài học thực hành\n\n### \d{2}\/\d{2}\/\d{4} · Từ việc: Viết Dockerfile\nAlpine nhẹ hơn\./);
    expect(after.description).toContain('Vì sao dùng alpine? :: Image nhỏ, build nhanh.');

    const link = await prisma.objectRelation.findFirst({ where: { fromObjectId: n.id, toObjectId: task.id, relationType: 'LEARNED_FROM' } });
    expect(link).not.toBeNull();
    const info = (await api.get(u.token, `/loop/objects/${task.id}`).expect(200)).body;
    expect(info.experience.state).toBe('REFLECTED');
    expect(info.experience.lessons).toHaveLength(1);
    expect(info.experience.lessons[0].note.id).toBe(n.id);
    expect(info.experience.undo.reflectionId).toBe(res.reflection.id);
  });

  it('E-RF-04 ghi chú mới nằm đúng các Không gian của việc', async () => {
    const u = await api.newUser();
    const s1 = await api.space(u.token, 'Không gian 1');
    const s2 = await api.space(u.token, 'Không gian 2');
    const task = await api.create(u.token, { type: 'TASK', title: 'Học Redis', spaceId: s1.id, reflectPref: 'ALWAYS' });
    await api.post(u.token, `/objects/${task.id}/spaces/${s2.id}`).expect(201);
    const res = (await reflect(u.token, { objectId: task.id, kind: 'NEW_NOTE', content: 'Dùng TTL cho cache.' }).expect(201)).body;
    expect(res.note.created).toBe(true);
    expect(res.note.title).toBe('Bài học: Học Redis');
    const placements = await prisma.spaceObject.findMany({ where: { objectId: res.note.id } });
    expect(placements.map((p) => p.spaceId).sort()).toEqual([s1.id, s2.id].sort());
  });

  it('E-RF-05 bỏ qua → không hỏi lại và rời hàng chờ', async () => {
    const u = await api.newUser();
    const task = await api.doneTask(u.token, 'Việc bỏ qua');
    expect((await api.get(u.token, '/loop/reflections/pending').expect(200)).body.total).toBe(1);
    const res = (await reflect(u.token, { objectId: task.id, kind: 'SKIPPED' }).expect(201)).body;
    expect(res.note).toBeNull();
    await api.patch(u.token, `/objects/${task.id}`, { status: 'TODO' }).expect(200);
    const again = (await api.patch(u.token, `/objects/${task.id}`, { status: 'DONE' }).expect(200)).body;
    expect(again.reflection).toBeUndefined();
    expect((await api.get(u.token, '/loop/reflections/pending').expect(200)).body.total).toBe(0);
    const info = (await api.get(u.token, `/loop/objects/${task.id}`).expect(200)).body;
    expect(info.experience.state).toBe('SKIPPED');
  });

  describe('E-RF-06 các lỗi kiểm tra (đúng nguyên văn)', () => {
    it('mục không tồn tại, trong Thùng rác, hoặc là Ghi chú', async () => {
      const u = await api.newUser();
      await reflect(u.token, { objectId: '11111111-1111-4111-8111-111111111111', kind: 'SKIPPED' }).expect(404);
      const t = await api.doneTask(u.token, 'Sắp vào rác');
      await api.patch(u.token, `/objects/${t.id}/lifecycle`, { action: 'TRASH' }).expect(200);
      let r = await reflect(u.token, { objectId: t.id, kind: 'SKIPPED' }).expect(400);
      expect(r.body.message).toBe('Mục này đang ở Thùng rác');
      const n = await api.note(u.token, 'Một ghi chú');
      r = await reflect(u.token, { objectId: n.id, kind: 'SKIPPED' }).expect(400);
      expect(r.body.message).toBe('Chỉ đúc kết được từ Việc, Sự kiện hoặc Tài liệu');
    });

    it('nội dung: bỏ qua kèm chữ, rỗng, quá dài', async () => {
      const u = await api.newUser();
      const t = await api.doneTask(u.token, 'Việc A');
      let r = await reflect(u.token, { objectId: t.id, kind: 'SKIPPED', content: 'xin chào' }).expect(400);
      expect(r.body.message).toBe('Bỏ qua thì không kèm nội dung');
      r = await reflect(u.token, { objectId: t.id, kind: 'NEW_NOTE', content: '   ' }).expect(400);
      expect(r.body.message).toBe('Hãy viết bài học (1–5.000 ký tự)');
      r = await reflect(u.token, { objectId: t.id, kind: 'NEW_NOTE', content: 'x'.repeat(5001) }).expect(400);
      expect(r.body.message).toBe('Hãy viết bài học (1–5.000 ký tự)');
    });

    it('ghi chú đích: thiếu, sai loại, không phải ghi chú gốc', async () => {
      const u = await api.newUser();
      const { task } = await spawned(u.token);
      let r = await reflect(u.token, { objectId: task.id, kind: 'APPEND_SOURCE', content: 'x' }).expect(400);
      expect(r.body.message).toBe('Cần chọn ghi chú để ghi bài học');
      const other = await api.create(u.token, { type: 'TASK', title: 'Không phải ghi chú' });
      r = await reflect(u.token, { objectId: task.id, kind: 'APPEND_OTHER', noteId: other.id, content: 'x' }).expect(400);
      expect(r.body.message).toBe('Chỉ ghi được bài học vào Ghi chú đang hoạt động');
      const stranger = await api.note(u.token, 'Ghi chú khác');
      r = await reflect(u.token, { objectId: task.id, kind: 'APPEND_SOURCE', noteId: stranger.id, content: 'x' }).expect(400);
      expect(r.body.message).toBe('Ghi chú này không phải ghi chú gốc của mục');
      const ok = await reflect(u.token, { objectId: task.id, kind: 'APPEND_OTHER', noteId: stranger.id, content: 'ghi vào ghi chú khác' });
      expect(ok.status).toBe(201);
    });

    it('bài học kèm ghi chép quá 10.000 ký tự', async () => {
      const u = await api.newUser();
      const t = await api.doneTask(u.token, 'Việc dài', { description: 'g'.repeat(6000) });
      const r = await reflect(u.token, { objectId: t.id, kind: 'NEW_NOTE', content: 'h'.repeat(5000), includeObjectNotes: true }).expect(400);
      expect(r.body.message).toBe('Bài học kèm ghi chép quá dài (tối đa 10.000 ký tự)');
    });
  });

  it('E-RF-07 hoàn tác ghi vào ghi chú gốc: văn bản, liên kết và thẻ ôn về như cũ', async () => {
    const u = await api.newUser();
    const { n, task } = await spawned(u.token);
    const res = (
      await reflect(u.token, { objectId: task.id, kind: 'APPEND_SOURCE', noteId: n.id, content: 'Bài học.\nQ? :: A.' }).expect(201)
    ).body;
    const undo = (await api.post(u.token, `/loop/reflections/${res.reflection.id}/undo`).expect(200)).body;
    expect(undo).toMatchObject({ undone: true, textRemoved: true, noteTrashed: false });
    expect(undo.cards.removed).toBe(1);
    const after = (await api.get(u.token, `/objects/${n.id}`).expect(200)).body;
    expect(after.description).toBe('Lý thuyết');
    expect(await prisma.reflection.count({ where: { objectId: task.id } })).toBe(0);
    expect(await prisma.objectRelation.count({ where: { toObjectId: task.id, relationType: 'LEARNED_FROM' } })).toBe(0);
  });

  it('E-RF-07b hoàn tác khi ghi chú đã bị sửa đúng đoạn đó → 409, không xoá bừa', async () => {
    const u = await api.newUser();
    const { n, task } = await spawned(u.token);
    const res = (await reflect(u.token, { objectId: task.id, kind: 'APPEND_SOURCE', noteId: n.id, content: 'Bài học gốc' }).expect(201)).body;
    const cur = (await api.get(u.token, `/objects/${n.id}`).expect(200)).body;
    await api.patch(u.token, `/objects/${n.id}`, { description: cur.description.replace('Bài học gốc', 'Bài học đã sửa') }).expect(200);
    const r = await api.post(u.token, `/loop/reflections/${res.reflection.id}/undo`).expect(409);
    expect(r.body.message).toBe('Ghi chú đã được sửa sau khi ghi bài học — hãy tự xoá đoạn này trong ghi chú');
    expect(await prisma.reflection.count({ where: { objectId: task.id } })).toBe(1);
  });

  it('E-RF-08 hoàn tác sau 10 phút → 409', async () => {
    const u = await api.newUser();
    const t = await api.doneTask(u.token, 'Việc cũ');
    const res = (await reflect(u.token, { objectId: t.id, kind: 'SKIPPED' }).expect(201)).body;
    await prisma.reflection.update({ where: { id: res.reflection.id }, data: { createdAt: new Date(Date.now() - 11 * 60 * 1000) } });
    const r = await api.post(u.token, `/loop/reflections/${res.reflection.id}/undo`).expect(409);
    expect(r.body.message).toBe('Đã quá 10 phút, không hoàn tác được');
  });

  it('E-RF-09 hàng chờ: lọc đúng, sắp theo thời điểm xong giảm dần, phân trang', async () => {
    const u = await api.newUser();
    const t1 = await api.doneTask(u.token, 'Mới nhất');
    const t2 = await api.doneTask(u.token, 'Giữa');
    const t3 = await api.doneTask(u.token, 'Cũ hơn');
    const skipped = await api.doneTask(u.token, 'Đã bỏ qua');
    const old = await api.doneTask(u.token, 'Quá 30 ngày');
    const now = Date.now();
    for (const [t, ago] of [[t1, 1 * H], [t2, 2 * H], [t3, 3 * H], [skipped, 4 * H], [old, 31 * D]] as const) {
      await prisma.object.update({ where: { id: t.id }, data: { completedAt: new Date(now - ago) } });
    }
    await reflect(u.token, { objectId: skipped.id, kind: 'SKIPPED' }).expect(201);

    const page = (await api.get(u.token, '/loop/reflections/pending').expect(200)).body;
    expect(page.total).toBe(3);
    expect(page.items.map((i: { object: { title: string } }) => i.object.title)).toEqual(['Mới nhất', 'Giữa', 'Cũ hơn']);
    expect(page.items[0].reasons[0].code).toBe('ALWAYS');
    const p2 = (await api.get(u.token, '/loop/reflections/pending?limit=2&offset=2').expect(200)).body;
    expect(p2.total).toBe(3);
    expect(p2.items).toHaveLength(1);
    expect(p2.items[0].object.title).toBe('Cũ hơn');
  });

  it('E-RF-10 việc lặp: lần kế tiếp giữ tuỳ chọn "Không hỏi"', async () => {
    const u = await api.newUser();
    const t = await api.create(u.token, {
      type: 'TASK',
      title: 'Việc lặp',
      dueDate: new Date(Date.now() + D).toISOString(),
      recurrence: { freq: 'WEEKLY', interval: 1 },
      reflectPref: 'NEVER',
    });
    const res = (await api.patch(u.token, `/objects/${t.id}`, { status: 'DONE' }).expect(200)).body;
    expect(res.reflection).toBeUndefined();
    expect(res.nextOccurrenceId).toBeTruthy();
    const next = (await api.get(u.token, `/objects/${res.nextOccurrenceId}`).expect(200)).body;
    expect(next.reflectPref).toBe('NEVER');
  });

  it('E-RF-11 tài khoản tắt nhắc → không hỏi, hàng chờ vẫn xem được', async () => {
    const u = await api.newUser();
    await api.patch(u.token, '/notifications/settings', { enableReflect: false }).expect(200);
    const t = await api.create(u.token, { type: 'TASK', title: 'Việc lớn', estimatedMinutes: 120 });
    const res = (await api.patch(u.token, `/objects/${t.id}`, { status: 'DONE' }).expect(200)).body;
    expect(res.reflection).toBeUndefined();
    expect((await api.get(u.token, '/loop/reflections/pending').expect(200)).body.total).toBe(1);
  });

  it('E-RF-12 đúc kết thủ công giữa chừng → sau đó xong không hỏi nữa', async () => {
    const u = await api.newUser();
    const t = await api.create(u.token, { type: 'TASK', title: 'Đang làm', status: 'IN_PROGRESS', estimatedMinutes: 120 });
    await reflect(u.token, { objectId: t.id, kind: 'NEW_NOTE', content: 'Rút ra giữa chừng', source: 'MANUAL' }).expect(201);
    const res = (await api.patch(u.token, `/objects/${t.id}`, { status: 'DONE' }).expect(200)).body;
    expect(res.reflection).toBeUndefined();
  });

  it('E-RF-13 ghi chú đích vượt 100.000 ký tự → 400 và không đổi gì (toàn vẹn)', async () => {
    const u = await api.newUser();
    const n = await api.note(u.token, 'Ghi chú khổng lồ', 'a'.repeat(99990));
    const t = await api.doneTask(u.token, 'Việc ghi vào');
    const r = await reflect(u.token, { objectId: t.id, kind: 'APPEND_OTHER', noteId: n.id, content: 'Quá chỗ rồi' }).expect(400);
    expect(r.body.message).toBe('Ghi chú quá dài (tối đa 100.000 ký tự) — hãy chọn ghi chú khác hoặc tạo ghi chú mới');
    const after = (await api.get(u.token, `/objects/${n.id}`).expect(200)).body;
    expect(after.description).toBe('a'.repeat(99990));
    expect(await prisma.reflection.count({ where: { objectId: t.id } })).toBe(0);
    expect(await prisma.objectRelation.count({ where: { toObjectId: t.id, relationType: 'LEARNED_FROM' } })).toBe(0);
  });

  it('E-RF-14 lịch sử bài học: lọc theo ngày giờ VN và loại bản bỏ qua', async () => {
    const u = await api.newUser();
    const t1 = await api.doneTask(u.token, 'Có bài học');
    const t2 = await api.doneTask(u.token, 'Bị bỏ qua');
    await reflect(u.token, { objectId: t1.id, kind: 'NEW_NOTE', content: 'Nội dung A' }).expect(201);
    await reflect(u.token, { objectId: t2.id, kind: 'SKIPPED' }).expect(201);
    const mine = (await api.get(u.token, '/loop/reflections').expect(200)).body;
    expect(mine.total).toBe(1);
    expect(mine.items[0]).toMatchObject({ kind: 'NEW_NOTE', object: { title: 'Có bài học' } });
    const withSkipped = (await api.get(u.token, '/loop/reflections?includeSkipped=true').expect(200)).body;
    expect(withSkipped.total).toBe(2);
    const farPast = (await api.get(u.token, '/loop/reflections?from=2020-01-01&to=2020-01-31').expect(200)).body;
    expect(farPast.total).toBe(0);
    await api.get(u.token, '/loop/reflections?from=abc').expect(400);
  });

  it('E-RF-16 cách ly: người khác không đúc kết/ghi vào mục của mình', async () => {
    const a = await api.newUser();
    const b = await api.newUser();
    const taskA = await api.doneTask(a.token, 'Việc của A');
    const noteA = await api.note(a.token, 'Ghi chú của A');
    const taskB = await api.doneTask(b.token, 'Việc của B');
    await reflect(b.token, { objectId: taskA.id, kind: 'NEW_NOTE', content: 'x' }).expect(404);
    await reflect(b.token, { objectId: taskB.id, kind: 'APPEND_OTHER', noteId: noteA.id, content: 'x' }).expect(404);
    await api.get(b.token, `/loop/objects/${taskA.id}`).expect(404);
    const res = (await reflect(a.token, { objectId: taskA.id, kind: 'NEW_NOTE', content: 'x' }).expect(201)).body;
    await api.post(b.token, `/loop/reflections/${res.reflection.id}/undo`).expect(404);
  });

  it('E-RF-17 hoàn tác ghi chú mới → ghi chú vào Thùng rác, không xoá vĩnh viễn', async () => {
    const u = await api.newUser();
    const t = await api.doneTask(u.token, 'Việc có ghi chú mới');
    const res = (await reflect(u.token, { objectId: t.id, kind: 'NEW_NOTE', content: 'Sẽ hoàn tác' }).expect(201)).body;
    const undo = (await api.post(u.token, `/loop/reflections/${res.reflection.id}/undo`).expect(200)).body;
    expect(undo.noteTrashed).toBe(true);
    const row = await prisma.object.findUnique({ where: { id: res.note.id } });
    expect(row?.lifecycle).toBe('TRASH');
  });

  it('E-RF-18 sự kiện đã kết thúc chỉ đáng đúc kết khi có lý do; tài liệu đúc kết thủ công được', async () => {
    const u = await api.newUser();
    const s = await api.space(u.token, 'Môn Mạng', { enableReflect: true });
    const ev = await api.create(u.token, {
      type: 'EVENT',
      title: 'Buổi học Mạng',
      startAt: new Date(Date.now() - 3 * H).toISOString(),
      endAt: new Date(Date.now() - 2 * H).toISOString(),
      spaceId: s.id,
    });
    const info = (await api.get(u.token, `/loop/objects/${ev.id}`).expect(200)).body;
    expect(info.experience.state).toBe('PENDING');
    expect(info.experience.eligibility.reasons[0].text).toBe('Không gian «Môn Mạng» bật nhắc đúc kết');
    const ref = await api.create(u.token, { type: 'REFERENCE', title: 'RFC 7519', url: 'https://www.rfc-editor.org/rfc/rfc7519' });
    expect((await api.get(u.token, `/loop/objects/${ref.id}`).expect(200)).body.experience.state).toBe('NOT_NEEDED');
    await reflect(u.token, { objectId: ref.id, kind: 'NEW_NOTE', content: 'Đọc xong RFC', source: 'MANUAL' }).expect(201);
    expect((await api.get(u.token, `/loop/objects/${ref.id}`).expect(200)).body.experience.state).toBe('REFLECTED');
  });

  it('reflectPref chỉ dành cho Việc/Sự kiện', async () => {
    const u = await api.newUser();
    const r = await api.post(u.token, '/objects', { type: 'NOTE', title: 'Ghi chú', reflectPref: 'ALWAYS' }).expect(400);
    expect(r.body.message).toBe('Chỉ Việc và Sự kiện có tuỳ chọn nhắc đúc kết');
    const n = await api.note(u.token, 'Ghi chú hợp lệ', undefined);
    const r2 = await api.patch(u.token, `/objects/${n.id}`, { reflectPref: 'NEVER' }).expect(400);
    expect(r2.body.message).toBe('Chỉ Việc và Sự kiện có tuỳ chọn nhắc đúc kết');
  });
});
