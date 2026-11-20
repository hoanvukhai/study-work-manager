import { INestApplication } from '@nestjs/common';
import { createApp, makeApi } from './helpers';

describe('Trang chủ: Không gian gần đây, mục mới sửa (e2e, plan/12 7.5)', () => {
  let app: INestApplication;
  let api: ReturnType<typeof makeApi>;

  beforeAll(async () => {
    app = await createApp();
    api = makeApi(app);
  });
  afterAll(async () => {
    await app.close();
  });

  const tomorrow = () => new Date(Date.now() + 86400000).toISOString();

  it('E-HOME-01 Không gian có mục mới sửa nhất đứng trước; đếm việc sắp hạn; mục mới sửa đủ loại kèm Không gian', async () => {
    const u = await api.newUser();
    const a = await api.space(u.token, 'A');
    const b = await api.space(u.token, 'B');
    await api.create(u.token, { type: 'NOTE', title: 'Ghi chú ở A', spaceId: a.id });
    await api.create(u.token, { type: 'TASK', title: 'Việc ở B', spaceId: b.id, dueDate: tomorrow() });
    const s1 = (await api.get(u.token, '/dashboard/summary').expect(200)).body;
    expect(s1.recentSpaces.slice(0, 2).map((x: { id: string }) => x.id)).toEqual([b.id, a.id]);
    expect(s1.recentSpaces.find((x: { id: string }) => x.id === b.id).dueSoon).toBe(1);
    expect(s1.recentSpaces.find((x: { id: string }) => x.id === a.id).dueSoon).toBe(0);
    expect(s1.recentItems[0]).toMatchObject({ title: 'Việc ở B', type: 'TASK', space: { id: b.id } });
    expect(s1.recentItems[1]).toMatchObject({ title: 'Ghi chú ở A', type: 'NOTE', space: { id: a.id } });

    // sửa ghi chú ở A thì A lên đầu
    const note = s1.recentItems[1];
    await api.patch(u.token, `/objects/${note.id}`, { title: 'Ghi chú ở A (sửa)' }).expect(200);
    const s2 = (await api.get(u.token, '/dashboard/summary').expect(200)).body;
    expect(s2.recentSpaces[0].id).toBe(a.id);
    expect(s2.recentItems[0].title).toBe('Ghi chú ở A (sửa)');
  });

  it('E-HOME-02 Không gian đã xoá không hiện; Không gian được mời có hiện', async () => {
    const owner = await api.newUser();
    const guest = await api.newUser();
    const gone = await api.space(owner.token, 'Sẽ xoá');
    await api.create(owner.token, { type: 'TASK', title: 'Việc trong Không gian xoá', spaceId: gone.id });
    await api.http.delete(`/api/v1/spaces/${gone.id}`).set(api.auth(owner.token)).expect(200);
    const shared = await api.space(owner.token, 'Chung');
    const inv = (await api.post(owner.token, `/spaces/${shared.id}/invites`, { email: guest.email, role: 'EDITOR' }).expect(201)).body;
    await api.post(guest.token, '/invites/accept', { token: String(inv.url).split('/invites/')[1] }).expect(200);
    await api.create(owner.token, { type: 'NOTE', title: 'Ghi chú chung', spaceId: shared.id });

    const o = (await api.get(owner.token, '/dashboard/summary').expect(200)).body;
    expect(o.recentSpaces.some((x: { id: string }) => x.id === gone.id)).toBe(false);
    expect(o.recentItems.some((x: { title: string }) => x.title === 'Việc trong Không gian xoá')).toBe(false);
    const g = (await api.get(guest.token, '/dashboard/summary').expect(200)).body;
    expect(g.recentSpaces[0].id).toBe(shared.id);
    expect(g.recentItems[0].title).toBe('Ghi chú chung');
  });
});
