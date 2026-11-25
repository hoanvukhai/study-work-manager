import { INestApplication } from '@nestjs/common';
import { createApp, makeApi, D, H } from './helpers';

describe('Lịch hiện đủ lần lặp (e2e, TG-1)', () => {
  let app: INestApplication;
  let api: ReturnType<typeof makeApi>;

  beforeAll(async () => {
    app = await createApp();
    api = makeApi(app);
  });
  afterAll(async () => {
    await app.close();
  });

  it('E-CAL-01 sự kiện hằng tuần có until: expand=1 ra đủ lần dự kiến (virtual, seriesId); không có expand chỉ ra lần thật', async () => {
    const u = await api.newUser();
    const s = await api.space(u.token, 'Lịch');
    const base = new Date('2026-12-07T03:00:00.000Z'); // 10:00 VN
    const until = new Date(base.getTime() + 14 * D); // 3 tuần: 07/12, 14/12, 21/12
    const head = await api.create(u.token, {
      type: 'EVENT',
      title: 'Họp tuần',
      spaceId: s.id,
      startAt: base.toISOString(),
      endAt: new Date(base.getTime() + H).toISOString(),
      recurrence: { freq: 'WEEKLY', interval: 1, until: until.toISOString() },
    });

    const from = new Date('2026-12-01T00:00:00.000Z').toISOString();
    const to = new Date('2026-12-31T23:59:59.000Z').toISOString();

    const plain = (await api.get(u.token, `/views/calendar?from=${from}&to=${to}`).expect(200)).body as { id: string }[];
    expect(plain.map((x) => x.id)).toEqual([head.id]);

    const expanded = (await api.get(u.token, `/views/calendar?from=${from}&to=${to}&expand=1`).expect(200)).body as {
      id: string;
      startAt: string;
      endAt: string;
      virtual?: boolean;
      seriesId?: string;
    }[];
    expect(expanded).toHaveLength(3);
    expect(expanded[0].id).toBe(head.id);
    expect(expanded[0].virtual).toBeUndefined();
    for (const v of expanded.slice(1)) {
      expect(v.virtual).toBe(true);
      expect(v.seriesId).toBe(head.id);
      expect(v.id.startsWith(`${head.id}:`)).toBe(true);
      expect(new Date(v.endAt).getTime() - new Date(v.startAt).getTime()).toBe(H);
    }
  });

  it('E-CAL-02 lọc theo spaceId; người khác không thấy; chuỗi đã vào Thùng rác không sinh lần dự kiến', async () => {
    const a = await api.newUser();
    const b = await api.newUser();
    const s1 = await api.space(a.token, 'S1');
    const s2 = await api.space(a.token, 'S2');
    const base = new Date('2026-12-07T03:00:00.000Z');
    const ev1 = await api.create(a.token, {
      type: 'EVENT',
      title: 'S1 lặp',
      spaceId: s1.id,
      startAt: base.toISOString(),
      endAt: new Date(base.getTime() + H).toISOString(),
      recurrence: { freq: 'WEEKLY', interval: 1 },
    });
    const trashed = await api.create(a.token, {
      type: 'EVENT',
      title: 'Bỏ rác',
      spaceId: s1.id,
      startAt: base.toISOString(),
      recurrence: { freq: 'WEEKLY', interval: 1 },
    });
    await api.patch(a.token, `/objects/${trashed.id}/lifecycle`, { action: 'TRASH' }).expect(200);
    await api.create(a.token, {
      type: 'EVENT',
      title: 'S2 lặp',
      spaceId: s2.id,
      startAt: base.toISOString(),
      recurrence: { freq: 'WEEKLY', interval: 1 },
    });

    const from = '2026-12-01T00:00:00.000Z';
    const to = '2026-12-28T00:00:00.000Z';
    const inS1 = (await api.get(a.token, `/views/calendar?from=${from}&to=${to}&spaceId=${s1.id}&expand=1`).expect(200)).body as {
      title: string;
      seriesId?: string;
      id: string;
    }[];
    expect(inS1.every((x) => x.title === 'S1 lặp' && (x.seriesId ?? x.id) === ev1.id)).toBe(true);
    expect(inS1.length).toBeGreaterThanOrEqual(2);

    const other = (await api.get(b.token, `/views/calendar?from=${from}&to=${to}&expand=1`).expect(200)).body as unknown[];
    expect(other).toHaveLength(0);
  });

  it('E-CAL-03 chuỗi hằng ngày khoảng 6 tuần không vượt 300; expand=x ra 400', async () => {
    const u = await api.newUser();
    const s = await api.space(u.token, 'Dày');
    const base = new Date('2026-10-01T03:00:00.000Z');
    for (let i = 0; i < 10; i++) {
      await api.create(u.token, {
        type: 'EVENT',
        title: `Chuỗi ${i}`,
        spaceId: s.id,
        startAt: base.toISOString(),
        recurrence: { freq: 'DAILY', interval: 1 },
      });
    }
    const from = '2026-10-02T00:00:00.000Z';
    const to = new Date(base.getTime() + 42 * D).toISOString();
    const res = (await api.get(u.token, `/views/calendar?from=${from}&to=${to}&expand=1`).expect(200)).body as { virtual?: boolean }[];
    expect(res.filter((x) => x.virtual).length).toBeLessThanOrEqual(300);

    await api.get(u.token, `/views/calendar?from=${from}&to=${to}&expand=x`).expect(400);
  });
});
