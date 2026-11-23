import { INestApplication } from '@nestjs/common';
import { createApp, makeApi } from './helpers';

describe('Báo cáo và ôn tập theo Không gian (e2e, plan/14 §3.8, §3.12)', () => {
  let app: INestApplication;
  let api: ReturnType<typeof makeApi>;

  beforeAll(async () => {
    app = await createApp();
    api = makeApi(app);
  });
  afterAll(async () => {
    await app.close();
  });


  it('E-BS-01 báo cáo tuần lọc được theo Không gian: việc xong, phút tập trung, thẻ ôn', async () => {
    const u = await api.newUser();
    const a = await api.space(u.token, 'A', { enableReview: true });
    const b = await api.space(u.token, 'B');
    const tA = await api.doneTask(u.token, 'Xong ở A', { spaceId: a.id });
    await api.doneTask(u.token, 'Xong ở B 1', { spaceId: b.id });
    await api.doneTask(u.token, 'Xong ở B 2', { spaceId: b.id });
    await api.post(u.token, '/study/sessions', { minutes: 25, objectId: tA.id }).expect(201);
    await api.post(u.token, '/study/sessions', { minutes: 10 }).expect(201); // không gắn mục nào

    const all = (await api.get(u.token, '/reports/weekly').expect(200)).body;
    expect(all.tasks.completed).toBe(3);
    expect(all.study.minutes).toBe(35);
    const onlyA = (await api.get(u.token, `/reports/weekly?spaceId=${a.id}`).expect(200)).body;
    expect(onlyA.tasks.completed).toBe(1);
    expect(onlyA.study.minutes).toBe(25); // phiên không gắn mục chỉ tính ở ngoài
    const onlyB = (await api.get(u.token, `/reports/weekly?spaceId=${b.id}`).expect(200)).body;
    expect(onlyB.tasks.completed).toBe(2);
    expect(onlyB.study.minutes).toBe(0);
    await api.get(u.token, '/reports/weekly?spaceId=khong-hop-le').expect(400);
  });

  it('E-BS-04 thời gian tập trung của một việc (24/11): cộng các phiên gắn với việc; việc chưa có phiên → 0; người khác → 404', async () => {
    const u = await api.newUser();
    const t = await api.create(u.token, { type: 'TASK', title: 'Viết chương 2' });
    const other = await api.create(u.token, { type: 'TASK', title: 'Việc khác' });
    expect((await api.get(u.token, `/study/objects/${t.id}/focus`).expect(200)).body).toMatchObject({ minutes: 0, sessions: 0, lastAt: null });
    await api.post(u.token, '/study/sessions', { minutes: 25, objectId: t.id }).expect(201);
    await api.post(u.token, '/study/sessions', { minutes: 50, objectId: t.id }).expect(201);
    await api.post(u.token, '/study/sessions', { minutes: 15, objectId: other.id }).expect(201);
    await api.post(u.token, '/study/sessions', { minutes: 10 }).expect(201);
    const f = (await api.get(u.token, `/study/objects/${t.id}/focus`).expect(200)).body;
    expect(f).toMatchObject({ minutes: 75, sessions: 2 });
    expect(f.lastAt).toBeTruthy();
    const o = await api.newUser();
    await api.get(o.token, `/study/objects/${t.id}/focus`).expect(404);
    await api.get(u.token, '/study/objects/khong-hop-le/focus').expect(400);
  });

  it('E-BS-02 /study/due-by-space: chỉ Không gian bật Ôn tập, đếm đúng thẻ đến hạn, xếp nhiều thẻ trước', async () => {
    const u = await api.newUser();
    const on1 = await api.space(u.token, 'Docker', { enableReview: true });
    const on2 = await api.space(u.token, 'Go', { enableReview: true });
    const off = await api.space(u.token, 'Không ôn');
    for (const [sp, n, tag] of [[on1, 3, 'D'], [on2, 1, 'G'], [off, 4, 'X']] as const) {
      await api.deck(u.token, `Bộ ${tag}`, api.pairs(n, tag), { spaceId: sp.id });
    }
    const res = (await api.get(u.token, '/study/due-by-space').expect(200)).body as { spaceId: string; name: string; dueNow: number }[];
    expect(res.map((r) => [r.name, r.dueNow])).toEqual([['Docker', 3], ['Go', 1]]);
  });

  it('E-BS-03 thống kê ôn tập theo Không gian chỉ đếm thẻ của Không gian đó', async () => {
    const u = await api.newUser();
    const a = await api.space(u.token, 'A', { enableReview: true });
    const b = await api.space(u.token, 'B', { enableReview: true });
    await api.deck(u.token, 'Bộ A', api.pairs(2, 'a'), { spaceId: a.id });
    await api.deck(u.token, 'Bộ B', api.pairs(5, 'b'), { spaceId: b.id });
    expect((await api.get(u.token, `/study/stats?spaceId=${a.id}`).expect(200)).body.dueNow).toBe(2);
    expect((await api.get(u.token, `/study/stats?spaceId=${b.id}`).expect(200)).body.dueNow).toBe(5);
    expect((await api.get(u.token, '/study/stats').expect(200)).body.dueNow).toBe(7);
  });
});
