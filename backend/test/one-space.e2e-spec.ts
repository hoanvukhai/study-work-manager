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

  it('E-OS-06 chuyển mục vào Không gian chung: cần quyền sửa; VIEWER thì không', async () => {
    const a = await api.newUser();
    const editor = await api.newUser();
    const viewer = await api.newUser();
    const shared = await api.space(a.token, 'Chung');
    for (const [u, role] of [[editor, 'EDITOR'], [viewer, 'VIEWER']] as const) {
      const r = (await api.post(a.token, `/spaces/${shared.id}/invites`, { email: u.email, role }).expect(201)).body;
      await api.post(u.token, '/invites/accept', { token: r.url.split('/invites/')[1] }).expect(200);
    }
    const mineEditor = await api.note(editor.token, 'Của editor');
    const mineViewer = await api.note(viewer.token, 'Của viewer');
    const moved = (await api.post(editor.token, `/objects/${mineEditor.id}/spaces/${shared.id}`).expect(201)).body;
    expect(moved.spaceObjects.map((x: { spaceId: string }) => x.spaceId)).toEqual([shared.id]);
    await api.post(viewer.token, `/objects/${mineViewer.id}/spaces/${shared.id}`).expect(404);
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
});
