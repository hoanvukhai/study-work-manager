import { asJson, cleanSteps, MAX_STEPS, readSteps, STEP_TEXT_MAX, uncheckAll } from './steps';

describe('Các bước của việc (QD-76)', () => {
  it('U-BD-01 cleanSteps gộp khoảng trắng, bỏ bước rỗng, giữ thứ tự và tick', () => {
    expect(
      cleanSteps([
        { text: '  Viết   dàn ý ', done: true },
        { text: '   ', done: false },
        { text: 'Làm slide', done: false },
      ]),
    ).toEqual([
      { text: 'Viết dàn ý', done: true },
      { text: 'Làm slide', done: false },
    ]);
    expect(cleanSteps(undefined)).toEqual([]);
  });

  it('U-BD-02 cleanSteps cắt tên quá dài và chỉ giữ tối đa MAX_STEPS bước', () => {
    const long = cleanSteps([{ text: 'x'.repeat(STEP_TEXT_MAX + 50), done: false }]);
    expect(long[0].text).toHaveLength(STEP_TEXT_MAX);
    const many = cleanSteps(Array.from({ length: MAX_STEPS + 20 }, (_, i) => ({ text: `b${i}`, done: false })));
    expect(many).toHaveLength(MAX_STEPS);
  });

  it('U-BD-03 readSteps đọc JSON của CSDL, bỏ phần tử lạ; không phải danh sách thì trả []', () => {
    expect(readSteps([{ text: 'A', done: true }, { text: 'B' }, 5, null, { done: true }, ['x']])).toEqual([
      { text: 'A', done: true },
      { text: 'B', done: false },
    ]);
    expect(readSteps({ text: 'A' })).toEqual([]);
    expect(readSteps(null)).toEqual([]);
    expect(readSteps(asJson([{ text: 'Z', done: true }]) as never)).toEqual([{ text: 'Z', done: true }]);
  });

  it('U-BD-04 uncheckAll bỏ hết tick và không đổi bản gốc', () => {
    const src = [{ text: 'A', done: true }, { text: 'B', done: false }];
    expect(uncheckAll(src)).toEqual([{ text: 'A', done: false }, { text: 'B', done: false }]);
    expect(src[0].done).toBe(true);
  });
});
