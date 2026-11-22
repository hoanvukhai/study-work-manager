import { INestApplication } from '@nestjs/common';
import { createApp, makeApi } from './helpers';

describe('Mỗi mục thuộc đúng một Không gian (e2e, plan/14 §3.9–3.10)', () => {
  let app: INestApplication;
  let api: ReturnType<typeof makeApi>;

  beforeAll(async () => {
    app = await createApp();
    api = makeApi(app);
  });
  afterAll(async () => {
    await app.close();
  });

  it('E-OS-01 đăng ký có sẵn «Không gian của tôi», chưa bật tính năng nào', async () => {
    const u = await api.newUser();
    const list = (await api.get(u.token, '/spaces').expect(200)).body as { name: string; settings: Record<string, unknown> }[];
    expect(list).toHaveLength(1);
    expect(list[0].name).toBe('Không gian của tôi');
    expect(list[0].settings).toEqual({});
  });

  it('E-OS-02 tạo mục không nêu Không gian → vào Không gian mặc định (cũ nhất còn dùng)', async () => {
    const u = await api.newUser();
    const first = (await api.get(u.token, '/spaces').expect(200)).body[0];
    await api.space(u.token, 'Không gian thứ hai');
    const o = await api.note(u.token, 'Ghi chú nhanh');
    expect(o.spaceObjects.map((x: { spaceId: string }) => x.spaceId)).toEqual([first.id]);
    // nhập Markdown không nêu Không gian cũng vậy
    const res = (await api.up(u.token, '/import/markdown').attach('files', Buffer.from('# Từ tệp\nnội dung'), 'tu-tep.md').expect(201)).body;
    const imported = (await api.get(u.token, `/objects/${res.notes[0].id}`).expect(200)).body;
    expect(imported.spaceObjects.map((x: { spaceId: string }) => x.spaceId)).toEqual([first.id]);
  });

  it('E-OS-03 gắn sang Không gian khác = chuyển: chỉ còn một dòng, Không gian cũ không còn mục', async () => {
    const u = await api.newUser();
    const a = await api.space(u.token, 'A');
    const b = await api.space(u.token, 'B');
    const o = await api.note(u.token, 'Di chuyển', undefined, a.id);
    const moved = (await api.post(u.token, `/objects/${o.id}/spaces/${b.id}`).expect(201)).body;
    expect(moved.spaceObjects.map((x: { spaceId: string }) => x.spaceId)).toEqual([b.id]);
    expect((await api.get(u.token, `/objects?spaceId=${a.id}`).expect(200)).body).toHaveLength(0);
    expect((await api.get(u.token, `/objects?spaceId=${b.id}`).expect(200)).body.map((x: { id: string }) => x.id)).toEqual([o.id]);
  });

  it('E-OS-04 gỡ khỏi Không gian → 400; chuyển sang Không gian của người khác → 404', async () => {
    const u = await api.newUser();
    const other = await api.newUser();
    const a = await api.space(u.token, 'A');
    const theirs = await api.space(other.token, 'Của người khác');
    const o = await api.note(u.token, 'Mục', undefined, a.id);
    const r = await api.http.delete(`/api/v1/objects/${o.id}/spaces/${a.id}`).set(api.auth(u.token)).expect(400);
    expect(r.body.message).toContain('phải thuộc một Không gian');
    await api.post(u.token, `/objects/${o.id}/spaces/${theirs.id}`).expect(404);
  });

  it('E-OS-05 ?unassigned=true luôn rỗng (không còn mục chưa xếp)', async () => {
    const u = await api.newUser();
    await api.note(u.token, 'Không nêu Không gian');
    expect((await api.get(u.token, '/objects?unassigned=true').expect(200)).body).toHaveLength(0);
  });

  it('E-OS-06 chỉ chuyển được mục vào Không gian của chính mình', async () => {
    const a = await api.newUser();
    const b = await api.newUser();
    const theirs = await api.space(a.token, 'Của A');
    const mine = await api.note(b.token, 'Của B');
    await api.post(b.token, `/objects/${mine.id}/spaces/${theirs.id}`).expect(404);
  });

  it('E-OS-07 không xoá hoặc lưu trữ được Không gian cuối cùng', async () => {
    const u = await api.newUser();
    const only = (await api.get(u.token, '/spaces').expect(200)).body[0];
    await api.http.delete(`/api/v1/spaces/${only.id}`).set(api.auth(u.token)).expect(400);
    const r = await api.patch(u.token, `/spaces/${only.id}`, { isArchived: true }).expect(400);
    expect(r.body.message).toContain('ít nhất một Không gian');
    const second = await api.space(u.token, 'Thứ hai');
    await api.patch(u.token, `/spaces/${only.id}`, { isArchived: true }).expect(200); // đã có Không gian khác
    await api.http.delete(`/api/v1/spaces/${second.id}`).set(api.auth(u.token)).expect(400); // nhưng cái này giờ là cuối
  });

  it('E-OS-08 chuyển việc đang thuộc Mốc: việc rời mốc cũ; chuyển Mốc: các việc trong mốc đi theo (QD-46)', async () => {
    const u = await api.newUser();
    const a = await api.space(u.token, 'A');
    const b = await api.space(u.token, 'B');
    const m = await api.create(u.token, { type: 'TASK', kind: 'MILESTONE', title: 'Mốc A', spaceId: a.id });
    const t1 = await api.create(u.token, { type: 'TASK', title: 'Việc 1', spaceId: a.id });
    const t2 = await api.create(u.token, { type: 'TASK', title: 'Việc 2', spaceId: a.id });
    for (const t of [t1, t2]) await api.post(u.token, '/relations', { fromObjectId: m.id, toObjectId: t.id, relationType: 'PARENT_OF' }).expect(201);

    // việc 1 sang B: rời Mốc A, Mốc A còn 1 việc
    const moved = (await api.post(u.token, `/objects/${t1.id}/spaces/${b.id}`).expect(201)).body;
    expect(moved.leftMilestoneId).toBe(m.id);
    const kids = (await api.get(u.token, `/relations/object/${m.id}`).expect(200)).body.outgoing.filter((r: { relationType: string }) => r.relationType === 'PARENT_OF');
    expect(kids.map((r: { toObjectId: string }) => r.toObjectId)).toEqual([t2.id]);

    // Mốc A sang B: việc 2 đi theo, vẫn thuộc mốc
    const mm = (await api.post(u.token, `/objects/${m.id}/spaces/${b.id}`).expect(201)).body;
    expect(mm.movedCount).toBe(2);
    expect(mm.leftMilestoneId).toBeNull();
    const t2now = (await api.get(u.token, `/objects/${t2.id}`).expect(200)).body;
    expect(t2now.spaceObjects.map((x: { spaceId: string }) => x.spaceId)).toEqual([b.id]);
    expect((await api.get(u.token, `/objects?spaceId=${a.id}`).expect(200)).body).toHaveLength(0);
  });
});
