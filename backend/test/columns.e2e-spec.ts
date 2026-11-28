import { INestApplication } from '@nestjs/common';
import { createApp, makeApi } from './helpers';

type Col = { id: string; name: string; group: string; position: number };

describe('Cột trạng thái tự đặt (e2e, QD-49)', () => {
  let app: INestApplication;
  let api: ReturnType<typeof makeApi>;

  beforeAll(async () => {
    app = await createApp();
    api = makeApi(app);
  });
  afterAll(async () => {
    await app.close();
  });

  const cols = async (t: string, spaceId: string) => (await api.get(t, `/spaces/${spaceId}/columns`).expect(200)).body as Col[];
  const names = (list: Col[]) => list.map((c) => c.name);
  const byName = (list: Col[], name: string) => list.find((c) => c.name === name)!;

  it('E-CL-01 Không gian mới (kể cả «Không gian của tôi» khi đăng ký, tạo từ mẫu) có sẵn 4 cột theo nhóm', async () => {
    const u = await api.newUser();
    const mine = (await api.get(u.token, '/spaces').expect(200)).body[0];
    expect(names(await cols(u.token, mine.id))).toEqual(['Cần làm', 'Đang làm', 'Xong', 'Đã huỷ']);
    const s = await api.space(u.token, 'Đồ án');
    expect((await cols(u.token, s.id)).map((c) => c.group)).toEqual(['TODO', 'IN_PROGRESS', 'DONE', 'CANCELLED']);
    const tpl = (await api.post(u.token, '/spaces/from-template', { templateId: 'project' }).expect(201)).body;
    expect(names(await cols(u.token, tpl.id))).toEqual(['Cần làm', 'Đang làm', 'Xong', 'Đã huỷ']);
  });

  it('E-CL-02 thêm «Chờ thầy xem» vào nhóm Đang làm; đặt việc vào cột thì trạng thái theo nhóm; tick xong thì về cột đầu nhóm Xong', async () => {
    const u = await api.newUser();
    const s = await api.space(u.token, 'Đồ án');
    const list = (await api.post(u.token, `/spaces/${s.id}/columns`, { name: '  Chờ thầy   xem ', group: 'IN_PROGRESS' }).expect(201)).body as Col[];
    expect(names(list)).toEqual(['Cần làm', 'Đang làm', 'Chờ thầy xem', 'Xong', 'Đã huỷ']);
    const cho = byName(list, 'Chờ thầy xem');

    const t = await api.create(u.token, { type: 'TASK', title: 'Chương 1', spaceId: s.id });
    expect(t).toMatchObject({ status: 'TODO', columnId: null });
    const moved = (await api.patch(u.token, `/objects/${t.id}`, { columnId: cho.id }).expect(200)).body;
    expect(moved).toMatchObject({ status: 'IN_PROGRESS', columnId: cho.id });

    // Tick xong (chỉ gửi trạng thái): về cột đầu nhóm Xong
    const done = (await api.patch(u.token, `/objects/${t.id}`, { status: 'DONE' }).expect(200)).body;
    expect(done).toMatchObject({ status: 'DONE', columnId: null });
    expect(done.completedAt).toBeTruthy();

    // Thêm việc thẳng vào cột (Bảng: «＋ Thêm việc» cuối cột)
    const added = await api.create(u.token, { type: 'TASK', title: 'Chương 2', spaceId: s.id, columnId: cho.id });
    expect(added).toMatchObject({ status: 'IN_PROGRESS', columnId: cho.id });

    // Gửi cả cột lẫn trạng thái không khớp nhóm → 400; null = về cột đầu của nhóm hiện tại
    await api.patch(u.token, `/objects/${added.id}`, { columnId: cho.id, status: 'TODO' }).expect(400);
    expect((await api.patch(u.token, `/objects/${added.id}`, { columnId: null }).expect(200)).body).toMatchObject({ status: 'IN_PROGRESS', columnId: null });
  });

  it('E-CL-03 (QD-51) chỉ nhóm Đang làm có cột tự đặt: đổi tên, trùng tên, tên quá dài, thêm vào nhóm khác, quá 6 cột → 400', async () => {
    const u = await api.newUser();
    const s = await api.space(u.token, 'S');
    const start = await cols(u.token, s.id);
    const renamed = (await api.patch(u.token, `/spaces/${s.id}/columns/${byName(start, 'Đang làm').id}`, { name: 'Đang viết' }).expect(200)).body as Col[];
    expect(names(renamed)).toContain('Đang viết');
    await api.patch(u.token, `/spaces/${s.id}/columns/${byName(renamed, 'Đang viết').id}`, { name: 'XONG' }).expect(400);
    // Cần làm, Xong, Đã huỷ: tên cố định, không thêm cột
    const fixed = await api.patch(u.token, `/spaces/${s.id}/columns/${byName(renamed, 'Cần làm').id}`, { name: 'Việc mới' }).expect(400);
    expect(String(fixed.body.message)).toContain('Chỉ đổi tên được cột trong nhóm Đang làm');
    for (const group of ['TODO', 'DONE', 'CANCELLED']) await api.post(u.token, `/spaces/${s.id}/columns`, { name: `Thêm ${group}`, group }).expect(400);
    await api.post(u.token, `/spaces/${s.id}/columns`, { name: 'a'.repeat(41), group: 'IN_PROGRESS' }).expect(400);
    for (let i = 0; i < 5; i++) await api.post(u.token, `/spaces/${s.id}/columns`, { name: `Bước ${i}`, group: 'IN_PROGRESS' }).expect(201);
    const r = await api.post(u.token, `/spaces/${s.id}/columns`, { name: 'Thừa', group: 'IN_PROGRESS' }).expect(400);
    expect(String(r.body.message)).toContain('tối đa 6');
  });

  it('E-CL-04 xếp lại trong nhóm; danh sách thiếu cột → 400', async () => {
    const u = await api.newUser();
    const s = await api.space(u.token, 'S');
    await api.post(u.token, `/spaces/${s.id}/columns`, { name: 'Chờ duyệt', group: 'IN_PROGRESS' }).expect(201);
    const list = await cols(u.token, s.id);
    const ids = list.map((c) => c.id);
    // đưa «Chờ duyệt» lên trước «Đang làm»
    const swapped = [ids[0], ids[2], ids[1], ids[3], ids[4]];
    expect(names((await api.http.put(`/api/v1/spaces/${s.id}/columns/order`).set(api.auth(u.token)).send({ ids: swapped }).expect(200)).body)).toEqual([
      'Cần làm',
      'Chờ duyệt',
      'Đang làm',
      'Xong',
      'Đã huỷ',
    ]);
    await api.http.put(`/api/v1/spaces/${s.id}/columns/order`).set(api.auth(u.token)).send({ ids: ids.slice(0, 3) }).expect(400);
  });

  it('E-CL-05 xoá cột: việc trong cột về cột đầu cùng nhóm; không xoá cột cuối của nhóm, không xoá Đã huỷ', async () => {
    const u = await api.newUser();
    const s = await api.space(u.token, 'S');
    const cho = byName((await api.post(u.token, `/spaces/${s.id}/columns`, { name: 'Chờ thầy xem', group: 'IN_PROGRESS' }).expect(201)).body, 'Chờ thầy xem');
    const t = await api.create(u.token, { type: 'TASK', title: 'Đang chờ thầy', spaceId: s.id, columnId: cho.id });
    const after = (await api.http.delete(`/api/v1/spaces/${s.id}/columns/${cho.id}`).set(api.auth(u.token)).expect(200)).body as Col[];
    expect(names(after)).toEqual(['Cần làm', 'Đang làm', 'Xong', 'Đã huỷ']);
    expect((await api.get(u.token, `/objects/${t.id}`).expect(200)).body).toMatchObject({ status: 'IN_PROGRESS', columnId: null });
    await api.http.delete(`/api/v1/spaces/${s.id}/columns/${byName(after, 'Cần làm').id}`).set(api.auth(u.token)).expect(400);
    await api.http.delete(`/api/v1/spaces/${s.id}/columns/${byName(after, 'Đã huỷ').id}`).set(api.auth(u.token)).expect(400);
    await api.http.delete(`/api/v1/spaces/${s.id}/columns/${byName(after, 'Đang làm').id}`).set(api.auth(u.token)).expect(400); // cột Đang làm cuối cùng
  });

  it('E-CL-06 cột của Không gian khác → 400; Không gian của người khác → 404', async () => {
    const u = await api.newUser();
    const v = await api.newUser();
    const a = await api.space(u.token, 'A');
    const b = await api.space(u.token, 'B');
    const colB = (await cols(u.token, b.id))[0];
    const t = await api.create(u.token, { type: 'TASK', title: 'Ở A', spaceId: a.id });
    await api.patch(u.token, `/objects/${t.id}`, { columnId: colB.id }).expect(400);
    await api.post(u.token, '/objects', { type: 'TASK', title: 'x', spaceId: a.id, columnId: colB.id }).expect(400);
    await api.post(u.token, '/objects', { type: 'NOTE', title: 'n', spaceId: a.id, columnId: (await cols(u.token, a.id))[0].id }).expect(400);
    await api.get(v.token, `/spaces/${a.id}/columns`).expect(404);
    await api.post(v.token, `/spaces/${a.id}/columns`, { name: 'Lạ', group: 'TODO' }).expect(404);
  });

  it('E-CL-07 chuyển việc sang Không gian khác hoặc tạo bản sao: về cột đầu của nhóm (cột thuộc Không gian)', async () => {
    const u = await api.newUser();
    const a = await api.space(u.token, 'A');
    const b = await api.space(u.token, 'B');
    const cho = byName((await api.post(u.token, `/spaces/${a.id}/columns`, { name: 'Chờ', group: 'IN_PROGRESS' }).expect(201)).body, 'Chờ');
    const t = await api.create(u.token, { type: 'TASK', title: 'Việc', spaceId: a.id, columnId: cho.id });
    const copy = (await api.post(u.token, `/objects/${t.id}/copy`).expect(201)).body;
    expect(copy).toMatchObject({ status: 'TODO', columnId: null });
    const moved = (await api.post(u.token, `/objects/${t.id}/spaces/${b.id}`).expect(201)).body;
    expect(moved).toMatchObject({ status: 'IN_PROGRESS', columnId: null });
  });

  it('E-CL-08 kéo thẻ ở Bảng vào cột tự đặt (views/kanban/move có columnId)', async () => {
    const u = await api.newUser();
    const s = await api.space(u.token, 'S');
    const cho = byName((await api.post(u.token, `/spaces/${s.id}/columns`, { name: 'Chờ', group: 'IN_PROGRESS' }).expect(201)).body, 'Chờ');
    const t = await api.create(u.token, { type: 'TASK', title: 'Kéo', spaceId: s.id });
    const res = (await api.patch(u.token, '/views/kanban/move', { objectId: t.id, status: 'IN_PROGRESS', columnId: cho.id }).expect(200)).body;
    expect(res).toMatchObject({ status: 'IN_PROGRESS', columnId: cho.id });
  });
});
