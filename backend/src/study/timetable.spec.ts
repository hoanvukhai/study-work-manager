import { buildSessions, vnDateKey, vnTimeOf, weekdayOfDateKey, MAX_SERIES_SESSIONS } from './timetable';

describe('buildSessions', () => {
  const base = { weekdays: [1], startTime: '07:30', endTime: '09:30', fromDate: '2026-09-07', toDate: '2026-12-14' };

  it('U-TT-01 mỗi thứ Hai từ 07/09 đến 14/12/2026 có 15 buổi', () => {
    const s = buildSessions(base);
    expect(s).toHaveLength(15);
    expect(s[0].no).toBe(1);
    expect(s[14].no).toBe(15);
  });

  it('U-TT-02 giờ tính theo giờ Việt Nam', () => {
    const [first] = buildSessions(base);
    expect(first.startAt.toISOString()).toBe('2026-09-07T00:30:00.000Z'); // 07:30 ngày 07/09 giờ VN = 00:30 UTC
    expect(vnDateKey(first.startAt)).toBe('2026-09-07');
    expect(vnTimeOf(first.endAt)).toBe('09:30');
  });

  it('U-TT-03 nhiều thứ trong tuần, đúng thứ tự thời gian', () => {
    const s = buildSessions({ ...base, weekdays: [2, 4], fromDate: '2026-09-07', toDate: '2026-09-20' });
    expect(s).toHaveLength(4);
    expect(s.map((x) => weekdayOfDateKey(vnDateKey(x.startAt)))).toEqual([2, 4, 2, 4]);
    expect(s[0].startAt.getTime()).toBeLessThan(s[1].startAt.getTime());
  });

  it('U-TT-04 ngày biên: từ ngày và đến ngày đều được tính', () => {
    const s = buildSessions({ ...base, fromDate: '2026-09-07', toDate: '2026-09-07' });
    expect(s).toHaveLength(1);
  });

  it('U-TT-05 chủ nhật là 7', () => {
    expect(weekdayOfDateKey('2026-11-01')).toBe(7);
    expect(weekdayOfDateKey('2026-11-02')).toBe(1);
  });

  it('U-TT-06 các lỗi nhập', () => {
    expect(() => buildSessions({ ...base, endTime: '07:30' })).toThrow('Giờ kết thúc');
    expect(() => buildSessions({ ...base, fromDate: '2026-12-01', toDate: '2026-11-01' })).toThrow('Ngày bắt đầu');
    expect(() => buildSessions({ ...base, weekdays: [] })).toThrow('ít nhất một thứ');
    expect(() => buildSessions({ ...base, weekdays: [8] })).toThrow('ít nhất một thứ');
    expect(() => buildSessions({ ...base, startTime: '7h30' })).toThrow('HH:mm');
    expect(() => buildSessions({ ...base, fromDate: '2026-09-08', toDate: '2026-09-10', weekdays: [1] })).toThrow('không có buổi nào');
  });

  it('U-TT-07 quá giới hạn số buổi', () => {
    expect(() => buildSessions({ ...base, weekdays: [1, 2, 3, 4, 5, 6, 7], fromDate: '2026-09-01', toDate: '2026-12-31' })).toThrow(`tối đa ${MAX_SERIES_SESSIONS}`);
  });
});
