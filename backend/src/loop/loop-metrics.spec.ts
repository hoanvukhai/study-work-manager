import { computeLoopStats } from './loop-metrics';

const titles = new Map([['n1', 'Docker'], ['n2', 'NestJS'], ['n3', 'Git'], ['n4', 'SQL']]);

describe('computeLoopStats', () => {
  it('U-RP-01 tỉ lệ làm tròn, pending = còn lại', () => {
    const s = computeLoopStats({
      eligibleDone: [
        { id: '1', kinds: ['APPEND_SOURCE'] },
        { id: '2', kinds: ['NEW_NOTE'] },
        { id: '3', kinds: ['SKIPPED'] },
      ],
      lessons: [],
      noteTitles: titles,
      spawnedCreated: 0,
      spawnedDone: 0,
    });
    expect(s).toMatchObject({ doneEligible: 3, reflected: 2, skipped: 1, pending: 0, reflectionRate: 67 });
  });
  it('U-RP-02 không có việc đáng đúc kết → tỉ lệ null', () => {
    const s = computeLoopStats({ eligibleDone: [], lessons: [], noteTitles: titles, spawnedCreated: 2, spawnedDone: 1 });
    expect(s.reflectionRate).toBeNull();
    expect(s).toMatchObject({ spawnedCreated: 2, spawnedDone: 1, pending: 0 });
  });
  it('U-RP-03 notesEnriched đếm ghi chú khác nhau, bỏ noteId null', () => {
    const s = computeLoopStats({
      eligibleDone: [],
      lessons: [{ noteId: 'n1' }, { noteId: 'n1' }, { noteId: 'n2' }, { noteId: null }],
      noteTitles: titles,
      spawnedCreated: 0,
      spawnedDone: 0,
    });
    expect(s.lessonsWritten).toBe(4);
    expect(s.notesEnriched).toBe(2);
  });
  it('U-RP-04 topNotes tối đa 3, giảm dần, cùng số thì theo tên', () => {
    const s = computeLoopStats({
      eligibleDone: [],
      lessons: [{ noteId: 'n2' }, { noteId: 'n2' }, { noteId: 'n1' }, { noteId: 'n3' }, { noteId: 'n4' }],
      noteTitles: titles,
      spawnedCreated: 0,
      spawnedDone: 0,
    });
    expect(s.topNotes).toEqual([
      { id: 'n2', title: 'NestJS', lessons: 2 },
      { id: 'n1', title: 'Docker', lessons: 1 },
      { id: 'n3', title: 'Git', lessons: 1 },
    ]);
  });
  it('U-RP-05 mục vừa có SKIPPED vừa có bản ghi thật tính là reflected', () => {
    const s = computeLoopStats({
      eligibleDone: [{ id: '1', kinds: ['SKIPPED', 'APPEND_OTHER'] }, { id: '2', kinds: [] }],
      lessons: [],
      noteTitles: titles,
      spawnedCreated: 0,
      spawnedDone: 0,
    });
    expect(s).toMatchObject({ reflected: 1, skipped: 0, pending: 1, reflectionRate: 50 });
  });
});
