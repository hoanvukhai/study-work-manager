import { parseQuickAdd } from './quick-add';

// Thứ Tư 28/10/2026, 10:00 giờ Việt Nam (= 03:00 UTC)
const NOW = new Date('2026-10-28T03:00:00.000Z');
const SPACES = [
  { id: 's1', name: 'Đồ án tốt nghiệp' },
  { id: 's2', name: 'Việc Freelance' },
];
const p = (text: string, now = NOW) => parseQuickAdd(text, now, SPACES);
const due = (text: string, now = NOW) => p(text, now).dueDate;

describe('parseQuickAdd — thêm nhanh bằng câu tiếng Việt', () => {
  it('U-QA-01 ví dụ đầy đủ: tiêu đề, thứ 6 17h, ưu tiên cao, Không gian, ước lượng 2h', () => {
    const r = p('Nộp chương 2 thứ 6 17h !cao @Đồ_án ~2h');
    expect(r).toMatchObject({
      title: 'Nộp chương 2',
      dueDate: '2026-10-30T10:00:00.000Z', // 17:00 thứ Sáu 30/10 (VN)
      priority: 'HIGH',
      spaceId: 's1',
      spaceName: 'Đồ án tốt nghiệp',
      estimatedMinutes: 120,
    });
    expect(r.recognized).toMatchObject({ date: 'T6 30/10', time: '17:00', priority: 'Cao', estimate: '2h' });
  });

  describe('ngày', () => {
    it('U-QA-02 mai / ngày mai / kia / ngày kia (không giờ → 23:59)', () => {
      expect(due('a mai')).toBe('2026-10-29T16:59:00.000Z');
      expect(due('a ngày mai')).toBe('2026-10-29T16:59:00.000Z');
      expect(due('a kia')).toBe('2026-10-30T16:59:00.000Z');
      expect(due('a ngày kia')).toBe('2026-10-30T16:59:00.000Z');
    });
    it('U-QA-03 hôm nay kèm giờ đã qua vẫn là hôm nay (người dùng nói rõ)', () => {
      expect(due('a hôm nay 9h')).toBe('2026-10-28T02:00:00.000Z');
    });
    it('U-QA-04 thứ N: ngày gần nhất ≥ hôm nay', () => {
      expect(due('a thứ 5')).toBe('2026-10-29T16:59:00.000Z'); // thứ Năm 29/10
      expect(due('a t7')).toBe('2026-10-31T16:59:00.000Z');
      expect(due('a thứ 2')).toBe('2026-11-02T16:59:00.000Z');
    });
    it('U-QA-05 đúng thứ của hôm nay: không giờ hoặc giờ đã qua → tuần sau; giờ còn sớm → hôm nay', () => {
      expect(due('a thứ 4')).toBe('2026-11-04T16:59:00.000Z');
      expect(due('a thứ 4 9h')).toBe('2026-11-04T02:00:00.000Z');
      expect(due('a thứ 4 17h')).toBe('2026-10-28T10:00:00.000Z');
    });
    it('U-QA-06 chủ nhật / cn', () => {
      expect(due('a chủ nhật')).toBe('2026-11-01T16:59:00.000Z');
      expect(due('a cn')).toBe('2026-11-01T16:59:00.000Z');
    });
    it('U-QA-07 tuần sau = thứ Hai tuần sau; cuối tuần = thứ Bảy', () => {
      expect(due('a tuần sau')).toBe('2026-11-02T16:59:00.000Z');
      expect(due('a cuối tuần')).toBe('2026-10-31T16:59:00.000Z');
    });
    it('U-QA-08 dd/mm và dd/mm/yyyy', () => {
      expect(due('a 15/11')).toBe('2026-11-15T16:59:00.000Z');
      expect(due('a 15/11/2027 8h')).toBe('2027-11-15T01:00:00.000Z');
    });
    it('U-QA-09 dd/mm không năm: lùi quá 7 ngày thì sang năm sau, gần đây thì giữ năm nay', () => {
      expect(due('a 1/10')).toBe('2027-10-01T16:59:00.000Z');
      expect(due('a 25/10')).toBe('2026-10-25T16:59:00.000Z');
    });
    it('U-QA-10 ngày không hợp lệ (31/13, 0/5) bị bỏ qua, giữ trong tiêu đề', () => {
      const r = p('hẹn 31/13');
      expect(r.dueDate).toBeNull();
      expect(r.title).toBe('hẹn 31/13');
    });
    it('U-QA-11 không phân biệt hoa thường và dấu', () => {
      expect(due('A NGÀY MAI')).toBe(due('a ngay mai'));
      expect(due('A THỨ 6')).toBe(due('a thu 6'));
    });
    it('U-QA-12 nhiều ngày cùng lúc: lấy cái đầu, phần còn lại ở lại tiêu đề', () => {
      const r = p('họp mai thứ 6');
      expect(r.dueDate).toBe('2026-10-29T16:59:00.000Z');
      expect(r.title).toBe('họp thứ 6');
    });
  });

  describe('giờ', () => {
    it('U-QA-13 17h, 17h30, 17:30', () => {
      expect(due('a mai 17h')).toBe('2026-10-29T10:00:00.000Z');
      expect(due('a mai 17h30')).toBe('2026-10-29T10:30:00.000Z');
      expect(due('a mai 17:30')).toBe('2026-10-29T10:30:00.000Z');
    });
    it('U-QA-14 chiều/tối cộng 12 giờ; sáng giữ nguyên; trưa 12h giữ, 1h trưa = 13h', () => {
      expect(due('a mai 5h chiều')).toBe('2026-10-29T10:00:00.000Z');
      expect(due('a mai 9 giờ tối')).toBe('2026-10-29T14:00:00.000Z');
      expect(due('a mai 8h sáng')).toBe('2026-10-29T01:00:00.000Z');
      expect(due('a mai 12h trưa')).toBe('2026-10-29T05:00:00.000Z');
      expect(due('a mai 1h trưa')).toBe('2026-10-29T06:00:00.000Z');
    });
    it('U-QA-15 chỉ có giờ: còn sớm → hôm nay; đã qua → ngày mai', () => {
      expect(due('a 17h')).toBe('2026-10-28T10:00:00.000Z');
      expect(due('a 8h')).toBe('2026-10-29T01:00:00.000Z');
    });
    it('U-QA-16 giờ không hợp lệ (25h, 12:75) không nhận', () => {
      const r = p('xem 25h');
      expect(r.dueDate).toBeNull();
      expect(r.title).toBe('xem 25h');
      expect(p('xem 12:75').dueDate).toBeNull();
    });
  });

  describe('ưu tiên, ước lượng, Không gian', () => {
    it('U-QA-17 !thấp !tb !cao !gấp và !1…!4', () => {
      expect(p('a !thấp').priority).toBe('LOW');
      expect(p('a !thap').priority).toBe('LOW');
      expect(p('a !tb').priority).toBe('MEDIUM');
      expect(p('a !cao').priority).toBe('HIGH');
      expect(p('a !gấp').priority).toBe('URGENT');
      expect(p('a !1').priority).toBe('LOW');
      expect(p('a !4').priority).toBe('URGENT');
      expect(p('a !xyz').priority).toBeNull();
      expect(p('a !xyz').title).toBe('a !xyz');
    });
    it('U-QA-18 ước lượng ~30p ~45ph ~2h ~1h30 ~45', () => {
      expect(p('a ~30p').estimatedMinutes).toBe(30);
      expect(p('a ~45ph').estimatedMinutes).toBe(45);
      expect(p('a ~2h').estimatedMinutes).toBe(120);
      expect(p('a ~1h30').estimatedMinutes).toBe(90);
      expect(p('a ~45').estimatedMinutes).toBe(45);
      expect(p('a ~0p').estimatedMinutes).toBeNull();
    });
    it('U-QA-19 Không gian: khớp tiền tố không dấu, dấu gạch dưới, dấu ngoặc kép', () => {
      expect(p('a @do_an').spaceId).toBe('s1');
      expect(p('a @Đồ_án_tốt').spaceId).toBe('s1');
      expect(p('a @"đồ án"').spaceId).toBe('s1');
      expect(p('a @Việc').spaceId).toBe('s2');
    });
    it('U-QA-20 Không gian không khớp: không mất chữ, giữ trong tiêu đề', () => {
      const r = p('làm bài @xyz');
      expect(r.spaceId).toBeNull();
      expect(r.title).toBe('làm bài @xyz');
    });
  });

  describe('ranh giới và trường hợp đặc biệt', () => {
    it('U-QA-21 không có ngày/giờ: dueDate null, tiêu đề nguyên vẹn', () => {
      const r = p('Mua sữa cho mèo');
      expect(r.dueDate).toBeNull();
      expect(r.title).toBe('Mua sữa cho mèo');
      expect(r.recognized).toEqual({});
    });
    it('U-QA-22 chỉ có lệnh, không có tiêu đề → tiêu đề rỗng (giao diện sẽ chặn)', () => {
      expect(p('mai 17h !cao').title).toBe('');
    });
    it('U-QA-23 sát nửa đêm giờ VN: 23:59 "mai" là ngày hôm sau; 00:01 "hôm nay" là ngày mới', () => {
      const late = new Date('2026-10-28T16:59:00.000Z'); // 23:59 thứ Tư (VN)
      expect(due('a mai', late)).toBe('2026-10-29T16:59:00.000Z');
      const early = new Date('2026-10-28T17:01:00.000Z'); // 00:01 thứ Năm 29/10 (VN)
      expect(due('a hôm nay', early)).toBe('2026-10-29T16:59:00.000Z');
    });
    it('U-QA-24 số 2 trong "chương 2" không bị nhầm thành giờ/thứ; chuỗi trống an toàn', () => {
      const r = p('đọc chương 2');
      expect(r.dueDate).toBeNull();
      expect(r.title).toBe('đọc chương 2');
      expect(p('').title).toBe('');
      expect(p('   ').dueDate).toBeNull();
    });
  });

  describe('lặp lại (24/11)', () => {
    it('U-QA-30 hằng ngày / hàng tuần / mỗi tháng: luật lặp, bỏ khỏi tiêu đề, không ghi ngày thì hạn hôm nay 23:59', () => {
      const r = p('Ôn từ vựng hằng ngày');
      expect(r.recurrence).toEqual({ freq: 'DAILY', interval: 1 });
      expect(r.title).toBe('Ôn từ vựng');
      expect(r.dueDate).toBe('2026-10-28T16:59:00.000Z');
      expect(r.recognized.repeat).toBe('Hằng ngày');
      expect(p('Họp nhóm hàng tuần').recurrence).toEqual({ freq: 'WEEKLY', interval: 1 });
      expect(p('Đóng tiền nhà mỗi tháng').recurrence).toEqual({ freq: 'MONTHLY', interval: 1 });
    });
    it('U-QA-31 mỗi thứ 2 9h: hằng tuần, hạn thứ Hai gần nhất 9:00; thứ 6 hằng tuần cũng được', () => {
      const r = p('Họp nhóm mỗi thứ 2 9h');
      expect(r.recurrence).toEqual({ freq: 'WEEKLY', interval: 1 });
      expect(r.title).toBe('Họp nhóm');
      expect(r.dueDate).toBe('2026-11-02T02:00:00.000Z');
      expect(p('Nộp báo cáo thứ 6 hằng tuần').recurrence).toEqual({ freq: 'WEEKLY', interval: 1 });
      expect(p('Nộp báo cáo thứ 6 hằng tuần').title).toBe('Nộp báo cáo');
    });
    it('U-QA-32 mỗi 2 tuần, 3 ngày một lần, cách tuần: khoảng lặp', () => {
      expect(p('Gặp thầy mỗi 2 tuần').recurrence).toEqual({ freq: 'WEEKLY', interval: 2 });
      expect(p('Tưới cây 3 ngày một lần').recurrence).toEqual({ freq: 'DAILY', interval: 3 });
      expect(p('Tưới cây 3 ngày một lần').title).toBe('Tưới cây');
      expect(p('Đi bơi cách tuần').recurrence).toEqual({ freq: 'WEEKLY', interval: 2 });
    });
    it('U-QA-33 có giờ mà không có ngày: hôm nay (giờ đã qua thì mai), vẫn lặp', () => {
      const r = p('Chạy bộ hằng ngày 6h');
      expect(r.recurrence).toEqual({ freq: 'DAILY', interval: 1 });
      expect(r.dueDate).toBe('2026-10-28T23:00:00.000Z');
    });
    it('U-QA-34 không có cụm lặp thì không lặp («ngày mai», «mỗi» đứng một mình)', () => {
      expect(p('Nộp bài ngày mai').recurrence).toBeNull();
      expect(p('Mỗi người một việc').recurrence).toBeNull();
    });
  });
});
