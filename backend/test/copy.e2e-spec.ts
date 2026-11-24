import { INestApplication } from '@nestjs/common';
import { createApp, makeApi, D } from './helpers';

describe('Tạo bản sao (e2e, QD-47)', () => {
  let app: INestApplication;
  let api: ReturnType<typeof makeApi>;

  beforeAll(async () => {
    app = await createApp();
    api = makeApi(app);
  });
  afterAll(async () => {
    await app.close();
  });

  it('E-CP-01 chép trong cùng Không gian: tên thêm «(bản sao)», việc về Cần làm, các bước bỏ tick, giữ hạn, lặp lại, ước lượng, Mốc', async () => {
    const u = await api.newUser();
    const s = await api.space(u.token, 'Môn A');
    const m = await api.create(u.token, { type: 'TASK', kind: 'MILESTONE', title: 'Giữa kỳ', spaceId: s.id });
    const due = new Date(Date.now() + 3 * D).toISOString();
    const t = await api.create(u.token, {
      type: 'TASK',
      title: 'Nộp báo cáo tuần',
      spaceId: s.id,
      status: 'DONE',
      priority: 'HIGH',
      estimatedMinutes: 60,
      dueDate: due,
      recurrence: { freq: 'WEEKLY', interval: 1 },
      steps: [
        { text: 'Viết', done: true },
        { text: 'Gửi', done: false },
      ],
    });
    await api.post(u.token, '/relations', { fromObjectId: m.id, toObjectId: t.id, relationType: 'PARENT_OF' }).expect(201);

    const c = (await api.post(u.token, `/objects/${t.id}/copy`).expect(201)).body;
    expect(c.id).not.toBe(t.id);
    expect(c).toMatchObject({ type: 'TASK', title: 'Nộp báo cáo tuần (bản sao)', status: 'TODO', priority: 'HIGH', estimatedMinutes: 60, recurrence: { freq: 'WEEKLY', interval: 1 } });
    expect(new Date(c.dueDate).toISOString()).toBe(due);
    expect(c.steps).toEqual([
      { text: 'Viết', done: false },
      { text: 'Gửi', done: false },
    ]); // bản sao làm lại từ đầu: bỏ tick
    expect((await api.get(u.token, `/objects/${t.id}`).expect(200)).body.steps[0].done).toBe(true); // bản gốc giữ nguyên
    expect(c.spaceObjects.map((x: { spaceId: string }) => x.spaceId)).toEqual([s.id]);
    const kids = (await api.get(u.token, `/relations/object/${m.id}`).expect(200)).body.outgoing.filter((r: { relationType: string }) => r.relationType === 'PARENT_OF');
    expect(kids.map((r: { toObjectId: string }) => r.toObjectId).sort()).toEqual([t.id, c.id].sort());

    // Bản sao là mục riêng: sửa bản sao không đổi bản gốc
    await api.patch(u.token, `/objects/${c.id}`, { title: 'Bản sao đã sửa' }).expect(200);
    expect((await api.get(u.token, `/objects/${t.id}`).expect(200)).body.title).toBe('Nộp báo cáo tuần');
  });

  it('E-CP-02 chép sang Không gian khác: giữ tên, không kèm Mốc, Mục liên quan; tài liệu giữ link', async () => {
    const u = await api.newUser();
    const a = await api.space(u.token, 'A');
    const b = await api.space(u.token, 'B');
    const m = await api.create(u.token, { type: 'TASK', kind: 'MILESTONE', title: 'Mốc A', spaceId: a.id });
    const t = await api.create(u.token, { type: 'TASK', title: 'Ôn chương 1', spaceId: a.id });
    const n = await api.note(u.token, 'Ghi chú', 'x', a.id);
    await api.post(u.token, '/relations', { fromObjectId: m.id, toObjectId: t.id, relationType: 'PARENT_OF' }).expect(201);
    await api.post(u.token, '/relations', { fromObjectId: t.id, toObjectId: n.id, relationType: 'RELATES_TO' }).expect(201);

    const c = (await api.post(u.token, `/objects/${t.id}/copy`, { spaceId: b.id }).expect(201)).body;
    expect(c.title).toBe('Ôn chương 1');
    expect(c.spaceObjects.map((x: { spaceId: string }) => x.spaceId)).toEqual([b.id]);
    const rels = (await api.get(u.token, `/relations/object/${c.id}`).expect(200)).body;
    expect(rels.outgoing).toHaveLength(0);
    expect(rels.incoming).toHaveLength(0);

    // Ghi chú có nguồn (QD-61): bản sao giữ nguồn
    const ref = await api.create(u.token, { type: 'NOTE', title: 'Giáo trình', url: 'https://drive.google.com/file/d/abc/view', spaceId: a.id });
    const rc = (await api.post(u.token, `/objects/${ref.id}/copy`, { spaceId: b.id }).expect(201)).body;
    expect(rc).toMatchObject({ type: 'NOTE', title: 'Giáo trình', url: 'https://drive.google.com/file/d/abc/view' });
  });

  it('E-CP-03 không chép được mục trong Thùng rác (400), mục hoặc Không gian của người khác (404)', async () => {
    const u = await api.newUser();
    const v = await api.newUser();
    const t = await api.create(u.token, { type: 'TASK', title: 'Của u' });
    const theirs = await api.space(v.token, 'Của v');
    await api.post(v.token, `/objects/${t.id}/copy`).expect(404);
    await api.post(u.token, `/objects/${t.id}/copy`, { spaceId: theirs.id }).expect(404);
    await api.post(u.token, `/objects/${t.id}/copy`, { spaceId: 'khong-phai-uuid' }).expect(400);
    await api.patch(u.token, `/objects/${t.id}/lifecycle`, { action: 'TRASH' }).expect(200);
    await api.post(u.token, `/objects/${t.id}/copy`).expect(400);
  });
});
