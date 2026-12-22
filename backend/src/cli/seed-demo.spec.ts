import { ObjectType, TaskStatus } from '@prisma/client';
import { isValidRule } from '../recurrence/recurrence';
import { buildDemoAccounts, DEMO_DOMAIN, DemoAccount, vnMidnight } from './demo-data';
import { parseSeedDemoArgs } from './seed-demo-args';

const NOW = new Date('2026-11-28T03:00:00Z').getTime(); // 10:00 sáng 28/11/2026 giờ Việt Nam

describe('seed-demo: đọc tham số (QD-101)', () => {
  it('không tham số = nạp; --xoa = xoá', () => {
    expect(parseSeedDemoArgs([])).toEqual({ remove: false });
    expect(parseSeedDemoArgs(['--xoa'])).toEqual({ remove: true });
  });
  it('tham số lạ thì báo lỗi', () => {
    expect(parseSeedDemoArgs(['--force'])).toMatch(/Không hiểu tham số/);
  });
});

describe('seed-demo: dữ liệu mẫu (QD-101)', () => {
  const accounts = buildDemoAccounts(NOW);
  const allKeys = (a: DemoAccount) => [...a.spaces.flatMap((s) => [...s.objects.map((o) => o.key), ...s.decks.map((d) => d.key)])];

  it('có 3 tài khoản, email đúng đuôi demo, không trùng nhau, tài khoản cuối để trống', () => {
    expect(accounts).toHaveLength(3);
    for (const a of accounts) expect(a.email.endsWith(`@${DEMO_DOMAIN}`)).toBe(true);
    expect(new Set(accounts.map((a) => a.email)).size).toBe(3);
    expect(accounts[2].spaces).toHaveLength(0);
  });

  it('tài khoản sinh viên đủ dày để trình bày', () => {
    const a = accounts[0];
    const objs = a.spaces.flatMap((s) => s.objects);
    expect(objs.length).toBeGreaterThanOrEqual(35);
    expect(a.spaces.flatMap((s) => s.decks).reduce((n, d) => n + d.cards.length, 0)).toBeGreaterThanOrEqual(15);
    expect(a.focus.length).toBeGreaterThanOrEqual(10);
    expect(a.notifications.length).toBeGreaterThanOrEqual(5);
    for (const t of [ObjectType.TASK, ObjectType.NOTE, ObjectType.EVENT]) expect(objs.some((o) => o.type === t)).toBe(true);
    expect(a.spaces.some((s) => s.archivedAt)).toBe(true);
    expect(objs.some((o) => o.trashedAt)).toBe(true);
  });

  it('khoá không trùng và mọi liên kết, phiên tập trung, thông báo trỏ tới khoá có thật', () => {
    for (const a of accounts) {
      const keys = allKeys(a);
      expect(new Set(keys).size).toBe(keys.length);
      const set = new Set(keys);
      const pairs = new Set<string>();
      for (const r of a.relations) {
        expect(set.has(r.from)).toBe(true);
        expect(set.has(r.to)).toBe(true);
        expect(r.from).not.toBe(r.to);
        expect(pairs.has(`${r.from}>${r.to}`)).toBe(false);
        pairs.add(`${r.from}>${r.to}`);
      }
      const spaces = new Set(a.spaces.map((s) => s.key));
      for (const f of a.focus) {
        expect(spaces.has(f.spaceKey)).toBe(true);
        if (f.objectKey) expect(set.has(f.objectKey)).toBe(true);
        expect(f.minutes).toBeGreaterThan(0);
      }
      for (const n of a.notifications) if (n.objectKey) expect(set.has(n.objectKey)).toBe(true);
      for (const s of a.spaces) for (const d of s.decks) if (d.noteKey) expect(set.has(d.noteKey)).toBe(true);
    }
  });

  it('mọi liên kết có ít nhất một đầu là ghi chú (QD-102)', () => {
    for (const a of accounts) {
      const notes = new Set(a.spaces.flatMap((s) => s.objects.filter((o) => o.type === ObjectType.NOTE).map((o) => o.key)));
      for (const r of a.relations) expect([r.from, r.to].some((k) => notes.has(k))).toBe(true);
    }
  });

  it('việc, sự kiện, thẻ hợp lệ theo luật của hệ thống', () => {
    for (const a of accounts) {
      for (const s of a.spaces) {
        expect(s.name.length).toBeLessThanOrEqual(100);
        for (const o of s.objects) {
          expect(o.title.length).toBeLessThanOrEqual(255);
          if (o.type === ObjectType.EVENT) {
            expect(o.start).toBeDefined();
            expect(o.end!.getTime()).toBeGreaterThan(o.start!.getTime());
          }
          if (o.status === TaskStatus.DONE) expect(o.completedAt).toBeDefined();
          if (o.recurrence) {
            expect(isValidRule(o.recurrence)).toBe(true);
            expect(o.due).toBeDefined();
          }
          if (o.column) expect((s.extraColumns ?? []).some((c) => c.name === o.column)).toBe(true);
        }
        for (const d of s.decks) {
          expect(d.cards.length).toBeGreaterThan(0);
          for (const c of d.cards) {
            expect(c.front.length).toBeLessThanOrEqual(500);
            expect(c.back.length).toBeLessThanOrEqual(2000);
          }
        }
      }
    }
  });

  it('sơ đồ tư duy và bảng vẽ là JSON đọc được, id không trùng, mũi tên nối vào khối có thật', () => {
    for (const a of accounts) {
      for (const o of a.spaces.flatMap((s) => s.objects)) {
        const kind = (o.metadata as { diagramType?: string } | undefined)?.diagramType;
        if (!kind) continue;
        const doc = JSON.parse(o.body!);
        expect(doc.v).toBe(1);
        if (kind === 'mindmap') {
          const ids: string[] = [];
          const walk = (n: { id: string; children: unknown[] }) => {
            ids.push(n.id);
            (n.children as { id: string; children: unknown[] }[]).forEach(walk);
          };
          walk(doc.root);
          expect(new Set(ids).size).toBe(ids.length);
        } else {
          const ids = doc.shapes.map((s: { id: string }) => s.id);
          expect(new Set(ids).size).toBe(ids.length);
          for (const s of doc.shapes) if (s.kind === 'arrow') {
            expect(ids).toContain(s.fromId);
            expect(ids).toContain(s.toId);
          }
        }
      }
    }
  });

  it('mọi mốc thời gian tính tương đối: có việc quá hạn, việc hôm nay và việc sắp tới, có thẻ đến hạn ôn', () => {
    const a = accounts[0];
    const objs = a.spaces.flatMap((s) => s.objects);
    const today = vnMidnight(NOW);
    const due = objs.filter((o) => o.type === ObjectType.TASK && o.status !== TaskStatus.DONE && o.due).map((o) => o.due!.getTime());
    expect(due.some((t) => t < today)).toBe(true);
    expect(due.some((t) => t > today + 86400000)).toBe(true);
    const cards = a.spaces.flatMap((s) => s.decks.flatMap((d) => d.cards));
    expect(cards.some((c) => c.dueAt.getTime() <= NOW)).toBe(true);
    expect(cards.some((c) => c.dueAt.getTime() > NOW)).toBe(true);
    // Chạy ở thời điểm khác thì mốc dịch theo
    const later = buildDemoAccounts(NOW + 10 * 86400000)[0].spaces[0].objects.find((o) => o.key === 't-ch3')!;
    const first = a.spaces[0].objects.find((o) => o.key === 't-ch3')!;
    expect(later.due!.getTime() - first.due!.getTime()).toBe(10 * 86400000);
  });

  it('có đúng một chủ đề công khai (tài khoản freelance) để minh hoạ liên kết chỉ xem', () => {
    const shared = accounts.flatMap((a) => a.spaces.filter((s) => s.shared));
    expect(shared).toHaveLength(1);
  });
});
