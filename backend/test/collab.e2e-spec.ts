import { INestApplication } from '@nestjs/common';
import { createApp, makeApi } from './loop-helpers';

type U = { token: string; id: string; email: string };

describe('C1 — Cộng tác nhóm: ma trận cách ly và quyền (e2e)', () => {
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
    const space = await api.space(a.token, 'Đồ án nhóm');
    const invite = async (u: U, role: 'EDITOR' | 'VIEWER') => {
      const r = (await api.post(a.token, `/spaces/${space.id}/invites`, { email: u.email, role }).expect(201)).body;
      await api.post(u.token, '/invites/accept', { token: tokenOf(r.url) }).expect(200);
    };
    await invite(b, 'EDITOR');
    await invite(c, 'VIEWER');
    return { a, b, c, d, space };
  }

  const notes = async (t: string, type?: string) =>
    (await api.get(t, `/notifications?limit=100${type ? '' : ''}`).expect(200)).body.items as { type: string; message: string; objectId: string | null }[];

  describe('lời mời và thành viên', () => {
    it('E-C1-01 mời → chấp nhận bằng liên kết; chỉ đúng email mới dùng được; chủ thấy danh sách', async () => {
      const a = await api.newUser('own');
      const b = await api.newUser('edt');
      const x = await api.newUser('oth');
      const space = await api.space(a.token, 'S');
      const inv = (await api.post(a.token, `/spaces/${space.id}/invites`, { email: b.email, role: 'EDITOR' }).expect(201)).body;
      expect(inv.url).toContain('/invites/');
      // người khác email → 403
      await api.post(x.token, '/invites/accept', { token: tokenOf(inv.url) }).expect(403);
      // người được mời thấy lời mời của mình
      expect((await api.get(b.token, '/invites/mine').expect(200)).body).toHaveLength(1);
      await api.post(b.token, '/invites/accept', { token: tokenOf(inv.url) }).expect(200);
      // lời mời đã dùng không dùng lại được
      await api.post(b.token, '/invites/accept', { token: tokenOf(inv.url) }).expect(404);
      const m = (await api.get(a.token, `/spaces/${space.id}/members`).expect(200)).body;
      expect(m.myRole).toBe('OWNER');
      expect(m.members.map((x: { role: string }) => x.role)).toEqual(['OWNER', 'EDITOR']);
      // thành viên chỉ thấy tên, không thấy email
      const mb = (await api.get(b.token, `/spaces/${space.id}/members`).expect(200)).body;
      expect(mb.members.every((x: { email: string | null }) => x.email === null)).toBe(true);
    });

    it('E-C1-02 chỉ chủ mời / đổi vai trò / mời ra; mời trùng thì thay; mời người đã là thành viên → 409', async () => {
      const { a, b, c, space } = await team();
      await api.post(b.token, `/spaces/${space.id}/invites`, { email: 'z@test.local', role: 'VIEWER' }).expect(403);
      await api.post(a.token, `/spaces/${space.id}/invites`, { email: b.email, role: 'EDITOR' }).expect(409);
      await api.patch(b.token, `/spaces/${space.id}/members/${c.id}`, { role: 'EDITOR' }).expect(403);
      await api.patch(a.token, `/spaces/${space.id}/members/${c.id}`, { role: 'EDITOR' }).expect(200);
      await api.post(a.token, `/spaces/${space.id}/invites`, { email: 'moi@test.local', role: 'VIEWER' }).expect(201);
      await api.post(a.token, `/spaces/${space.id}/invites`, { email: 'MOI@test.local', role: 'EDITOR' }).expect(201);
      const pend = (await api.get(a.token, `/spaces/${space.id}/invites`).expect(200)).body;
      expect(pend).toHaveLength(1);
      expect(pend[0].role).toBe('EDITOR');
      await api.http.delete(`/api/v1/spaces/${space.id}/invites/${pend[0].id}`).set(api.auth(a.token)).expect(200);
      await api.post(a.token, `/spaces/${space.id}/invites`, { email: 'x@test.local', role: 'OWNER' }).expect(400);
    });

    it('E-C1-03 Không gian chung hiện ở danh sách của thành viên, kèm vai trò; chỉ chủ sửa/xoá Không gian', async () => {
      const { b, d, space } = await team();
      const list = (await api.get(b.token, '/spaces').expect(200)).body as { id: string; role: string; ownerName: string }[];
      const mine = list.find((s) => s.id === space.id);
      expect(mine?.role).toBe('EDITOR');
      expect(mine?.ownerName).toBe('Người Học');
      expect((await api.get(d.token, '/spaces').expect(200)).body.find((s: { id: string }) => s.id === space.id)).toBeUndefined();
      await api.get(b.token, `/spaces/${space.id}`).expect(200);
      await api.get(d.token, `/spaces/${space.id}`).expect(404);
      await api.patch(b.token, `/spaces/${space.id}`, { name: 'Đổi tên' }).expect(404);
      await api.http.delete(`/api/v1/spaces/${space.id}`).set(api.auth(b.token)).expect(404);
    });
  });

  describe('cách ly và quyền trên mục', () => {
    it('E-C1-04 VR1: thành viên thấy mục trong Không gian chung; người ngoài nhận 404', async () => {
      const { a, b, c, d, space } = await team();
      const t = await api.create(a.token, { type: 'TASK', title: 'Việc của A', spaceId: space.id });
      for (const u of [b, c]) {
        await api.get(u.token, `/objects/${t.id}`).expect(200);
        const list = (await api.get(u.token, `/objects?spaceId=${space.id}`).expect(200)).body;
        expect(list.map((o: { id: string }) => o.id)).toContain(t.id);
      }
      await api.get(d.token, `/objects/${t.id}`).expect(404);
      expect((await api.get(d.token, `/objects?spaceId=${space.id}`).expect(200)).body).toHaveLength(0);
      // trang chung (không lọc Không gian) vẫn chỉ có mục của chính mình
      expect((await api.get(b.token, '/objects').expect(200)).body).toHaveLength(0);
    });

    it('E-C1-05 VR2: chỉ thấy các Không gian chung; Không gian riêng của chủ mục bị ẩn', async () => {
      const { a, b, space } = await team();
      const priv = await api.space(a.token, 'Riêng tư của A');
      const t = await api.create(a.token, { type: 'NOTE', title: 'Ghi chú hai nơi', spaceId: space.id });
      await api.post(a.token, `/objects/${t.id}/spaces/${priv.id}`).expect(201);
      const seenByB = (await api.get(b.token, `/objects/${t.id}`).expect(200)).body;
      expect(seenByB.spaceObjects.map((x: { spaceId: string }) => x.spaceId)).toEqual([space.id]);
      const seenByA = (await api.get(a.token, `/objects/${t.id}`).expect(200)).body;
      expect(seenByA.spaceObjects).toHaveLength(2);
      const listB = (await api.get(b.token, `/objects?spaceId=${space.id}`).expect(200)).body;
      expect(listB[0].spaceObjects.map((x: { spaceId: string }) => x.spaceId)).toEqual([space.id]);
    });

    it('E-C1-06 VR3/VR5: VIEWER không sửa/không tạo; EDITOR sửa được và tạo mục thuộc về mình', async () => {
      const { a, b, c, space } = await team();
      const t = await api.create(a.token, { type: 'TASK', title: 'Việc', spaceId: space.id });
      await api.patch(c.token, `/objects/${t.id}`, { title: 'Sửa lén' }).expect(403);
      await api.post(c.token, '/objects', { type: 'NOTE', title: 'Của viewer', spaceId: space.id }).expect(404);
      await api.patch(b.token, `/objects/${t.id}`, { title: 'Sửa bởi B', status: 'IN_PROGRESS' }).expect(200);
      expect((await api.get(a.token, `/objects/${t.id}`).expect(200)).body.title).toBe('Sửa bởi B');
      const mine = (await api.post(b.token, '/objects', { type: 'NOTE', title: 'Của B', spaceId: space.id }).expect(201)).body;
      expect(mine.userId).not.toBe(a.id);
      // chủ Không gian thấy mục của B (VR1) và sửa được (VR3)
      await api.get(a.token, `/objects/${mine.id}`).expect(200);
      await api.patch(a.token, `/objects/${mine.id}`, { title: 'A sửa' }).expect(200);
    });

    it('E-C1-07 VR4: lưu trữ / Thùng rác / chuyển loại / xoá chỉ chủ mục; mục vào Thùng rác thì thành viên không thấy', async () => {
      const { a, b, space } = await team();
      const t = await api.create(a.token, { type: 'NOTE', title: 'Ghi chú', spaceId: space.id });
      await api.patch(b.token, `/objects/${t.id}/lifecycle`, { action: 'TRASH' }).expect(404);
      await api.patch(b.token, `/objects/${t.id}/convert-type`, { targetType: 'TASK' }).expect(404);
      await api.http.delete(`/api/v1/objects/${t.id}`).set(api.auth(b.token)).expect(404);
      await api.patch(a.token, `/objects/${t.id}/lifecycle`, { action: 'TRASH' }).expect(200);
      await api.get(b.token, `/objects/${t.id}`).expect(404);
    });

    it('E-C1-08 VR7: người khác hoàn thành việc của chủ thì KHÔNG hiện khung đúc kết; luật lặp không đổi được', async () => {
      const { a, b, space } = await team();
      const t = await api.create(a.token, { type: 'TASK', title: 'Việc lớn', estimatedMinutes: 120, reflectPref: 'ALWAYS', spaceId: space.id });
      const r = await api.patch(b.token, `/objects/${t.id}`, { status: 'DONE', reflectPref: 'NEVER', recurrence: { freq: 'DAILY', interval: 1 } }).expect(200);
      expect(r.body.status).toBe('DONE');
      expect(r.body.reflection).toBeUndefined();
      const after = (await api.get(a.token, `/objects/${t.id}`).expect(200)).body;
      expect(after.reflectPref).toBe('ALWAYS');
      expect(after.recurrence).toBeNull();
      // hàng chờ đúc kết và nhật ký bài học của B không chứa việc của A
      expect((await api.get(b.token, '/loop/reflections/pending').expect(200)).body.total).toBe(0);
      await api.post(b.token, '/loop/reflections', { objectId: t.id, kind: 'SKIPPED', source: 'MANUAL' }).expect(404);
    });

    it('E-C1-09 rời nhóm: mất quyền ngay; mục tạo ra vẫn của mình; việc được giao được bỏ giao', async () => {
      const { a, b, space } = await team();
      const t = await api.create(a.token, { type: 'TASK', title: 'Giao cho B', spaceId: space.id });
      await api.patch(a.token, `/objects/${t.id}`, { assigneeId: b.id }).expect(200);
      await api.http.delete(`/api/v1/spaces/${space.id}/members/${b.id}`).set(api.auth(b.token)).expect(200);
      await api.get(b.token, `/objects/${t.id}`).expect(404);
      await api.patch(b.token, `/objects/${t.id}`, { title: 'x' }).expect(404);
      expect((await api.get(b.token, '/spaces').expect(200)).body.find((s: { id: string }) => s.id === space.id)).toBeUndefined();
      expect((await api.get(a.token, `/objects/${t.id}`).expect(200)).body.assigneeId).toBeNull();
      // chủ không rời được
      await api.http.delete(`/api/v1/spaces/${space.id}/members/${a.id}`).set(api.auth(a.token)).expect(400);
    });

    it('E-C1-10 chủ mời thành viên ra → mất quyền ngay; thành viên không mời được người khác ra', async () => {
      const { a, b, c, space } = await team();
      const t = await api.create(a.token, { type: 'NOTE', title: 'N', spaceId: space.id });
      await api.http.delete(`/api/v1/spaces/${space.id}/members/${c.id}`).set(api.auth(b.token)).expect(403);
      await api.http.delete(`/api/v1/spaces/${space.id}/members/${c.id}`).set(api.auth(a.token)).expect(200);
      await api.get(c.token, `/objects/${t.id}`).expect(404);
    });
  });

  describe('giao việc, bình luận, hoạt động, thông báo', () => {
    it('E-C1-11 giao việc: chỉ cho thành viên; có thông báo ASSIGNED; lọc "được giao cho tôi"', async () => {
      const { a, b, d, space } = await team();
      const t = await api.create(a.token, { type: 'TASK', title: 'Viết chương 3', spaceId: space.id });
      await api.patch(a.token, `/objects/${t.id}`, { assigneeId: d.id }).expect(400);
      const res = (await api.patch(a.token, `/objects/${t.id}`, { assigneeId: b.id }).expect(200)).body;
      expect(res.assignee).toMatchObject({ id: b.id });
      const n = (await notes(b.token)).find((x) => x.type === 'ASSIGNED');
      expect(n?.objectId).toBe(t.id);
      const mine = (await api.get(b.token, '/objects?assignedToMe=true').expect(200)).body;
      expect(mine.map((o: { id: string }) => o.id)).toEqual([t.id]);
      expect((await api.get(d.token, '/objects?assignedToMe=true').expect(200)).body).toHaveLength(0);
      // ghi chú không giao được; bỏ giao bằng null
      const note = await api.create(a.token, { type: 'NOTE', title: 'N', spaceId: space.id });
      await api.patch(a.token, `/objects/${note.id}`, { assigneeId: b.id }).expect(400);
      expect((await api.patch(a.token, `/objects/${t.id}`, { assigneeId: null }).expect(200)).body.assigneeId).toBeNull();
    });

    it('E-C1-12 bình luận: mọi thành viên bình luận; chỉ tác giả sửa/xoá; thông báo COMMENTED và MENTIONED', async () => {
      const { a, b, c, d, space } = await team();
      const t = await api.create(a.token, { type: 'TASK', title: 'Có bình luận', spaceId: space.id });
      const c1 = (await api.post(b.token, `/objects/${t.id}/comments`, { content: 'Mình sẽ làm phần này' }).expect(201)).body;
      expect(c1.mine).toBe(true);
      expect((await notes(a.token)).some((x) => x.type === 'COMMENTED')).toBe(true);
      await api.post(c.token, `/objects/${t.id}/comments`, { content: 'Cho mình xem với @Người Học' }).expect(201);
      expect((await notes(a.token)).some((x) => x.type === 'MENTIONED')).toBe(true);
      const list = (await api.get(a.token, `/objects/${t.id}/comments`).expect(200)).body;
      expect(list).toHaveLength(2);
      expect(list[0].mine).toBe(false);
      await api.patch(a.token, `/comments/${c1.id}`, { content: 'sửa hộ' }).expect(403);
      await api.http.delete(`/api/v1/comments/${c1.id}`).set(api.auth(a.token)).expect(403);
      await api.patch(b.token, `/comments/${c1.id}`, { content: 'đã sửa' }).expect(200);
      await api.http.delete(`/api/v1/comments/${c1.id}`).set(api.auth(b.token)).expect(200);
      expect((await api.get(a.token, `/objects/${t.id}/comments`).expect(200)).body).toHaveLength(1);
      // người ngoài: 404; nội dung rỗng/quá dài: 400
      await api.get(d.token, `/objects/${t.id}/comments`).expect(404);
      await api.post(d.token, `/objects/${t.id}/comments`, { content: 'x' }).expect(404);
      await api.post(b.token, `/objects/${t.id}/comments`, { content: '   ' }).expect(400);
      await api.post(b.token, `/objects/${t.id}/comments`, { content: 'x'.repeat(5001) }).expect(400);
    });

    it('E-C1-13 bình luận chỉ ở mục thuộc Không gian chung', async () => {
      const a = await api.newUser('own');
      const t = await api.create(a.token, { type: 'TASK', title: 'Việc riêng' });
      await api.post(a.token, `/objects/${t.id}/comments`, { content: 'tự nói' }).expect(400);
    });

    it('E-C1-14 nhật ký hoạt động ghi đủ, chỉ thành viên xem; Không gian riêng không ghi', async () => {
      const { a, b, d, space } = await team();
      const t = await api.create(b.token, { type: 'TASK', title: 'Việc của B', spaceId: space.id });
      await api.patch(a.token, `/objects/${t.id}`, { status: 'DONE' }).expect(200);
      await api.post(a.token, `/objects/${t.id}/comments`, { content: 'Tốt' }).expect(201);
      const feed = (await api.get(b.token, `/spaces/${space.id}/activity`).expect(200)).body as { action: string; actor: { fullName: string } }[];
      const actions = feed.map((f) => f.action);
      expect(actions).toEqual(expect.arrayContaining(['MEMBER_JOINED', 'OBJECT_CREATED', 'STATUS_CHANGED', 'COMMENTED']));
      expect(feed[0].action).toBe('COMMENTED'); // mới nhất trước
      await api.get(d.token, `/spaces/${space.id}/activity`).expect(404);
      const priv = await api.space(a.token, 'Riêng');
      const pt = await api.create(a.token, { type: 'TASK', title: 'x', spaceId: priv.id });
      await api.patch(a.token, `/objects/${pt.id}`, { status: 'DONE' }).expect(200);
      expect((await api.get(a.token, `/spaces/${priv.id}/activity`).expect(200)).body).toHaveLength(0);
    });

    it('E-C1-15 tiến độ Không gian chung tính cả việc của mọi thành viên', async () => {
      const { a, b, space } = await team();
      await api.create(a.token, { type: 'TASK', title: 'A1', status: 'DONE', spaceId: space.id });
      await api.create(b.token, { type: 'TASK', title: 'B1', spaceId: space.id });
      const sp = (await api.get(b.token, `/spaces/${space.id}`).expect(200)).body;
      expect(sp.progress).toEqual({ done: 1, total: 2 });
    });

    it('E-C1-16 báo cáo tuần của thành viên không lẫn việc của người khác', async () => {
      const { a, b, space } = await team();
      const t = await api.create(a.token, { type: 'TASK', title: 'Việc', spaceId: space.id });
      await api.patch(a.token, `/objects/${t.id}`, { assigneeId: b.id }).expect(200);
      // báo cáo tuần của B chỉ tính việc B làm (không tính việc A)
      const rep = (await api.get(b.token, '/reports/weekly').expect(200)).body;
      expect(JSON.stringify(rep)).not.toContain('Việc');
    });
  });
});
