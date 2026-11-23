import { clampText, parseCardsJson, parseStepsJson } from './ai-validate';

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
  it('U-AI-04 clampText: null → rỗng, cắt đúng độ dài', () => {
    expect(clampText(null, 5)).toBe('');
    expect(Array.from(clampText('x'.repeat(3000), 1500)).length).toBe(1500);
  });
  it('U-AI-05 gợi ý bước: mảng chuỗi (cả dạng {title}); bỏ «1.», «- [ ]»; bỏ trùng và bước đã có, không phân biệt dấu; tối đa 8', () => {
    const r = parseStepsJson('```json\n["1. Đọc lại đề bài", "- [ ] Lập dàn ý", {"title":"Viết phần mở đầu"}, "lập DÀN Ý", "Đọc tài liệu", 5, ""]\n```', ['Doc tai lieu']);
    expect(r).toEqual(['Đọc lại đề bài', 'Lập dàn ý', 'Viết phần mở đầu']);
    expect(parseStepsJson(JSON.stringify(Array.from({ length: 12 }, (_, i) => `Bước ${i}`)))).toHaveLength(8);
    // Gemini đôi khi bọc mảng trong một đối tượng
    expect(parseStepsJson('{"steps":["Gom số liệu","Viết kết quả"]}')).toEqual(['Gom số liệu', 'Viết kết quả']);
  });
  it('U-AI-06 gợi ý bước: bỏ bước quá dài; không phải mảng JSON → null; hợp lệ mà không có gì mới → mảng rỗng', () => {
    expect(parseStepsJson(JSON.stringify(['a'.repeat(121), 'Ngắn gọn']))).toEqual(['Ngắn gọn']);
    expect(parseStepsJson('xin lỗi tôi không làm được')).toBeNull();
    expect(parseStepsJson('{"steps": 1}')).toBeNull();
    expect(parseStepsJson('["Đã có"]', ['Đã có'])).toEqual([]);
  });
});
