import { cleanDraft, clampText, parseCardsJson } from './ai-validate';

describe('Kiểm tra kết quả AI (B1)', () => {
  it('U-AI-01 đọc mảng JSON thẻ, kể cả khi có rào ```json và chữ thừa', () => {
    const r = parseCardsJson('Đây là thẻ:\n```json\n[{"front":"A là gì?","back":"B"},{"front":"C?","back":"D"}]\n```');
    expect(r).toEqual([{ front: 'A là gì?', back: 'B' }, { front: 'C?', back: 'D' }]);
  });
  it('U-AI-02 loại thẻ chứa "::", thiếu trường, quá dài, trùng; tối đa 10', () => {
    const big = Array.from({ length: 15 }, (_, i) => ({ front: `Câu ${i}`, back: 'đáp' }));
    const r = parseCardsJson(JSON.stringify([{ front: 'x :: y', back: 'z' }, { front: 'ok', back: 'ok' }, { front: 'ok', back: 'trùng' }, { front: 5, back: 'x' }, { front: 'a'.repeat(201), back: 'b' }, ...big]))!;
    expect(r.map((c) => c.front)).not.toContain('x :: y');
    expect(r.filter((c) => c.front === 'ok')).toHaveLength(1);
    expect(r).toHaveLength(10);
  });
  it('U-AI-03 không phải JSON hợp lệ / mảng rỗng → null', () => {
    expect(parseCardsJson('xin lỗi tôi không làm được')).toBeNull();
    expect(parseCardsJson('[1, 2')).toBeNull();
    expect(parseCardsJson('[]')).toBeNull();
    expect(parseCardsJson('{"front":"a"}')).toBeNull();
  });
  it('U-AI-04 bản nháp bài học: bỏ rào, tiêu đề thừa, cắt độ dài', () => {
    expect(cleanDraft('```\nNội dung\n```')).toBe('Nội dung');
    expect(cleanDraft('# Tiêu đề\nNội dung thật')).toBe('Nội dung thật');
    expect(Array.from(cleanDraft('x'.repeat(3000))).length).toBe(1500);
    expect(clampText(null, 5)).toBe('');
  });
});
