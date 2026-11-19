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

  const cards = (n: number, tag: string) => Array.from({ length: n }, (_, i) => `${tag} hỏi ${i} :: đáp ${i}`).join('\n');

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

  it('E-BS-02 /study/due-by-space: chỉ Không gian bật Ôn tập, đếm đúng thẻ đến hạn, xếp nhiều thẻ trước', async () => {
    const u = await api.newUser();
    const on1 = await api.space(u.token, 'Docker', { enableReview: true });
    const on2 = await api.space(u.token, 'Go', { enableReview: true });
    const off = await api.space(u.token, 'Không ôn');
    for (const [sp, n, tag] of [[on1, 3, 'D'], [on2, 1, 'G'], [off, 4, 'X']] as const) {
      const note = await api.note(u.token, `Ghi chú ${tag}`, cards(n, tag), sp.id);
      await api.post(u.token, `/study/notes/${note.id}/sync-cards`).expect(200);
    }
    const res = (await api.get(u.token, '/study/due-by-space').expect(200)).body as { spaceId: string; name: string; dueNow: number }[];
    expect(res.map((r) => [r.name, r.dueNow])).toEqual([['Docker', 3], ['Go', 1]]);
  });

  it('E-BS-03 thống kê ôn tập theo Không gian chỉ đếm thẻ của Không gian đó', async () => {
    const u = await api.newUser();
    const a = await api.space(u.token, 'A', { enableReview: true });
    const b = await api.space(u.token, 'B', { enableReview: true });
    const nA = await api.note(u.token, 'NA', cards(2, 'a'), a.id);
    const nB = await api.note(u.token, 'NB', cards(5, 'b'), b.id);
    for (const n of [nA, nB]) await api.post(u.token, `/study/notes/${n.id}/sync-cards`).expect(200);
    expect((await api.get(u.token, `/study/stats?spaceId=${a.id}`).expect(200)).body.dueNow).toBe(2);
    expect((await api.get(u.token, `/study/stats?spaceId=${b.id}`).expect(200)).body.dueNow).toBe(5);
    expect((await api.get(u.token, '/study/stats').expect(200)).body.dueNow).toBe(7);
  });
});
