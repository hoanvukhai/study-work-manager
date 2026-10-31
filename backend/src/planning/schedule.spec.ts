import { dailyWindows, planBlocks, subtract } from './schedule';

// Thứ Tư 28/10/2026 08:00 giờ VN (= 01:00 UTC)
const NOW = new Date('2026-10-28T01:00:00.000Z');
const opts = { now: NOW, days: 3, dayStartMin: 480, dayEndMin: 1320 };
const t = (id: string, minutes: number, due: string | null = null) => ({ id, title: id, estimatedMinutes: minutes, dueDate: due ? new Date(due) : null });
const hhmm = (iso: string) => new Date(new Date(iso).getTime() + 7 * 3600000).toISOString().slice(11, 16);

describe('Gợi ý xếp lịch (B4)', () => {
  it('U-PB-01 subtract cắt khoảng trống đúng ở giữa, đầu, cuối', () => {
    expect(subtract([{ start: 0, end: 10 }], { start: 3, end: 5 })).toEqual([{ start: 0, end: 3 }, { start: 5, end: 10 }]);
    expect(subtract([{ start: 0, end: 10 }], { start: -1, end: 4 })).toEqual([{ start: 4, end: 10 }]);
    expect(subtract([{ start: 0, end: 10 }], { start: 8, end: 20 })).toEqual([{ start: 0, end: 8 }]);
    expect(subtract([{ start: 0, end: 10 }], { start: 20, end: 30 })).toEqual([{ start: 0, end: 10 }]);
  });
  it('U-PB-02 dailyWindows: không bắt đầu trước hiện tại; bỏ phần còn quá ngắn', () => {
    const w = dailyWindows({ ...opts, now: new Date('2026-10-28T14:50:00.000Z') }); // 21:50 VN, còn 10 phút
    expect(w).toHaveLength(2); // hôm nay bị bỏ
    expect(dailyWindows(opts)).toHaveLength(3);
  });
  it('U-PB-03 việc 60 phút đặt ở đầu ngày làm việc', () => {
    const r = planBlocks([t('a', 60)], [], opts);
    expect(r.blocks).toHaveLength(1);
    expect(hhmm(r.blocks[0].start)).toBe('08:00');
    expect(hhmm(r.blocks[0].end)).toBe('09:00');
    expect(r.unplaced).toEqual([]);
  });
  it('U-PB-04 việc dài được chia khối ≤ 120 phút, có nghỉ 10 phút', () => {
    const r = planBlocks([t('a', 300)], [], opts);
    expect(r.blocks.map((b) => (new Date(b.end).getTime() - new Date(b.start).getTime()) / 60000)).toEqual([120, 120, 60]);
    expect(hhmm(r.blocks[1].start)).toBe('10:10');
  });
  it('U-PB-05 tránh khoảng bận', () => {
    const busy = [{ start: new Date('2026-10-28T01:00:00Z').getTime(), end: new Date('2026-10-28T03:00:00Z').getTime() }]; // 08–10 VN
    const r = planBlocks([t('a', 30)], busy, opts);
    expect(hhmm(r.blocks[0].start)).toBe('10:00');
  });
  it('U-PB-06 phải kết thúc trước hạn chót; không kịp thì vào unplaced', () => {
    const r = planBlocks([t('a', 120, '2026-10-28T02:00:00Z')], [], opts); // hạn 09:00 VN, chỉ còn 60 phút
    expect(r.blocks).toHaveLength(1);
    expect((new Date(r.blocks[0].end).getTime() - new Date(r.blocks[0].start).getTime()) / 60000).toBe(60);
    expect(r.unplaced).toEqual([{ taskId: 'a', minutesLeft: 60, reason: 'Không đủ chỗ trống trước hạn' }]);
  });
  it('U-PB-07 nhiều việc theo thứ tự đưa vào, không chồng lên nhau', () => {
    const r = planBlocks([t('a', 60), t('b', 60)], [], opts);
    const [x, y] = r.blocks;
    expect(new Date(y.start).getTime()).toBeGreaterThanOrEqual(new Date(x.end).getTime() + 10 * 60000);
  });
  it('U-PB-08 hết chỗ trong khoảng ngày chọn → unplaced, không ném lỗi', () => {
    const r = planBlocks([t('a', 5000)], [], { ...opts, days: 1 });
    expect(r.unplaced[0].minutesLeft).toBeGreaterThan(0);
    expect(r.blocks.length).toBeGreaterThan(0);
  });
});
