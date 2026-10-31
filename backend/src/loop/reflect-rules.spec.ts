import { evaluateReflection, formatMinutes, reflectionState, ReflectContext, suggestTarget, truncate } from './reflect-rules';

const base = (over: Partial<ReflectContext> = {}): ReflectContext => ({
  type: 'TASK',
  title: 'Viết Dockerfile',
  pref: 'AUTO',
  status: 'DONE',
  ended: false,
  estimatedMinutes: null,
  childCount: 0,
  isChild: false,
  recurrenceFreq: null,
  sources: [],
  linkedNotes: [],
  reflectSpaces: [],
  focusMinutes: 0,
  ...over,
});
const note = { id: 'n1', type: 'NOTE' as const, title: 'Docker cơ bản' };

describe('evaluateReflection — 18 ví dụ trong spec/03 L1.2', () => {
  it('U-RF-01 việc 15 phút, không liên kết → không đáng', () => {
    expect(evaluateReflection(base({ estimatedMinutes: 15 }))).toEqual({ eligible: false, reasons: [] });
  });
  it('U-RF-02 việc 90 phút → đáng, lý do BIG', () => {
    const r = evaluateReflection(base({ estimatedMinutes: 90 }));
    expect(r.eligible).toBe(true);
    expect(r.reasons.map((x) => x.text)).toEqual(['Việc lớn (ước lượng 1 giờ 30 phút)']);
  });
  it('U-RF-03 việc sinh từ ghi chú → đáng, lý do SPAWNED', () => {
    const r = evaluateReflection(base({ sources: [note], estimatedMinutes: 20 }));
    expect(r.eligible).toBe(true);
    expect(r.reasons[0].text).toBe('Sinh ra từ ghi chú «Docker cơ bản»');
  });
  it('U-RF-04 chưa xong → không đáng', () => {
    expect(evaluateReflection(base({ status: 'IN_PROGRESS', estimatedMinutes: 90 })).eligible).toBe(false);
  });
  it('U-RF-05 đã huỷ → không đáng', () => {
    expect(evaluateReflection(base({ status: 'CANCELLED', estimatedMinutes: 90 })).eligible).toBe(false);
  });
  it('U-RF-06 NEVER → không đáng', () => {
    expect(evaluateReflection(base({ pref: 'NEVER', estimatedMinutes: 90 })).eligible).toBe(false);
  });
  it('U-RF-07 ALWAYS việc 10 phút → đáng', () => {
    const r = evaluateReflection(base({ pref: 'ALWAYS', estimatedMinutes: 10 }));
    expect(r.eligible).toBe(true);
    expect(r.reasons[0].text).toBe('Bạn đã chọn luôn đúc kết cho mục này');
  });
  it('U-RF-08 lặp hằng ngày bị chặn', () => {
    const r = evaluateReflection(base({ recurrenceFreq: 'DAILY', estimatedMinutes: 90 }));
    expect(r.eligible).toBe(false);
    expect(r.suppressedBy).toBe('DAILY');
  });
  it('U-RF-09 lặp hằng ngày nhưng ALWAYS → đáng', () => {
    expect(evaluateReflection(base({ recurrenceFreq: 'DAILY', pref: 'ALWAYS' })).eligible).toBe(true);
  });
  it('U-RF-10 việc con trong Không gian bật nhắc → bị chặn', () => {
    const r = evaluateReflection(base({ isChild: true, reflectSpaces: [{ id: 's', name: 'X' }] }));
    expect(r.eligible).toBe(false);
    expect(r.suppressedBy).toBe('CHILD');
  });
  it('U-RF-11 việc con sinh từ ghi chú → đáng', () => {
    expect(evaluateReflection(base({ isChild: true, sources: [note] })).eligible).toBe(true);
  });
  it('U-RF-12 có 3 việc con', () => {
    const r = evaluateReflection(base({ childCount: 3 }));
    expect(r.reasons[0].text).toBe('Có 3 việc con');
  });
  it('U-RF-13 tập trung 75 phút', () => {
    const r = evaluateReflection(base({ focusMinutes: 75 }));
    expect(r.reasons[0].text).toBe('Đã tập trung 1 giờ 15 phút cho việc này');
  });
  it('U-RF-14 sự kiện chưa kết thúc → không đáng', () => {
    expect(evaluateReflection(base({ type: 'EVENT', status: null, ended: false, reflectSpaces: [{ id: 's', name: 'X' }] })).eligible).toBe(false);
  });
  it('U-RF-15 sự kiện đã kết thúc trong Không gian bật nhắc → đáng', () => {
    const r = evaluateReflection(base({ type: 'EVENT', status: null, ended: true, reflectSpaces: [{ id: 's', name: 'Môn Mạng' }] }));
    expect(r.eligible).toBe(true);
    expect(r.reasons[0].text).toBe('Không gian «Môn Mạng» bật nhắc đúc kết');
  });
  it('U-RF-16 sự kiện đã kết thúc nhưng không lý do → không đáng', () => {
    expect(evaluateReflection(base({ type: 'EVENT', status: null, ended: true, estimatedMinutes: 500, childCount: 5 })).eligible).toBe(false);
  });
  it('U-RF-17 tài liệu không bao giờ tự động', () => {
    expect(evaluateReflection(base({ type: 'REFERENCE', status: null, pref: 'AUTO', sources: [note] })).eligible).toBe(false);
  });
  it('U-RF-18 đủ 7 lý do theo thứ tự cố định', () => {
    const r = evaluateReflection(
      base({
        pref: 'ALWAYS',
        sources: [note],
        linkedNotes: [{ id: 'a', title: 'A' }, { id: 'b', title: 'B' }],
        reflectSpaces: [{ id: 's', name: 'S' }],
        estimatedMinutes: 120,
        childCount: 2,
        focusMinutes: 60,
      }),
    );
    expect(r.reasons.map((x) => x.code)).toEqual(['ALWAYS', 'SPAWNED', 'LINKED', 'SPACE', 'BIG', 'SUBTASKS', 'FOCUS']);
    expect(r.reasons[2].text).toBe('Có liên kết với ghi chú «A» và 1 ghi chú khác');
  });
  it('nguồn là tài liệu → câu "từ tài liệu"', () => {
    const r = evaluateReflection(base({ sources: [{ id: 'r', type: 'REFERENCE', title: 'RFC 7519' }] }));
    expect(r.reasons[0].text).toBe('Sinh ra từ tài liệu «RFC 7519»');
  });
});

describe('reflectionState', () => {
  it('U-RF-19 có bản ghi thật → REFLECTED (kể cả việc chưa xong)', () => {
    expect(reflectionState(base({ status: 'IN_PROGRESS' }), ['NEW_NOTE'])).toBe('REFLECTED');
  });
  it('U-RF-20 chỉ SKIPPED → SKIPPED', () => {
    expect(reflectionState(base(), ['SKIPPED'])).toBe('SKIPPED');
  });
  it('U-RF-21 TODO → NOT_YET', () => {
    expect(reflectionState(base({ status: 'TODO' }), [])).toBe('NOT_YET');
  });
  it('U-RF-22 tài liệu → NOT_NEEDED', () => {
    expect(reflectionState(base({ type: 'REFERENCE', status: null }), [])).toBe('NOT_NEEDED');
  });
  it('U-RF-23 sự kiện chưa kết thúc → NOT_YET; việc đáng đúc kết → PENDING', () => {
    expect(reflectionState(base({ type: 'EVENT', status: null, ended: false }), [])).toBe('NOT_YET');
    expect(reflectionState(base({ estimatedMinutes: 90 }), [])).toBe('PENDING');
    expect(reflectionState(base({ estimatedMinutes: 10 }), [])).toBe('NOT_NEEDED');
  });
});

describe('tiện ích', () => {
  it('U-RF-24 formatMinutes', () => {
    expect(formatMinutes(45)).toBe('45 phút');
    expect(formatMinutes(60)).toBe('1 giờ');
    expect(formatMinutes(90)).toBe('1 giờ 30 phút');
    expect(formatMinutes(600)).toBe('10 giờ');
  });
  it('U-RF-25 cắt tiêu đề 60 ký tự kèm …', () => {
    const long = 'a'.repeat(80);
    const r = evaluateReflection(base({ sources: [{ id: 'x', type: 'NOTE', title: long }] }));
    expect(r.reasons[0].text).toBe(`Sinh ra từ ghi chú «${'a'.repeat(59)}…»`);
    expect(truncate('abc', 5)).toBe('abc');
  });
});

describe('suggestTarget', () => {
  it('U-ST-01 nguồn là ghi chú → APPEND_SOURCE', () => {
    expect(suggestTarget(base({ sources: [note] }))).toEqual({ kind: 'APPEND_SOURCE', noteId: 'n1', noteTitle: 'Docker cơ bản' });
  });
  it('U-ST-02 nguồn là tài liệu + có ghi chú liên kết → APPEND_OTHER', () => {
    const s = suggestTarget(base({ sources: [{ id: 'r', type: 'REFERENCE', title: 'RFC' }], linkedNotes: [{ id: 'k', title: 'JWT' }] }));
    expect(s).toEqual({ kind: 'APPEND_OTHER', noteId: 'k', noteTitle: 'JWT' });
  });
  it('U-ST-03 không gì cả → NEW_NOTE cắt 255', () => {
    expect(suggestTarget(base({ title: 'Viết test' }))).toEqual({ kind: 'NEW_NOTE', newNoteTitle: 'Bài học: Viết test' });
    const s = suggestTarget(base({ title: 'x'.repeat(400) }));
    expect(s.kind === 'NEW_NOTE' && Array.from(s.newNoteTitle).length).toBe(255);
  });
  it('U-ST-04 nhiều nguồn → lấy nguồn đầu (mới nhất)', () => {
    const s = suggestTarget(base({ sources: [{ id: 'new', type: 'NOTE', title: 'Mới' }, note] }));
    expect(s).toMatchObject({ kind: 'APPEND_SOURCE', noteId: 'new' });
  });
});
