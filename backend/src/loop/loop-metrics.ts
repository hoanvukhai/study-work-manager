// Chỉ số vòng lặp trong Báo cáo tuần — HÀM THUẦN (spec/03 L4). Chỉ đo theo hướng tích cực (QD-24).

export interface LoopStatsInput {
  /** Các mục TASK/EVENT xong trong tuần và đáng đúc kết; `kinds` = mọi bản đúc kết đã có (bất kỳ lúc nào). */
  eligibleDone: { id: string; kinds: ('APPEND_SOURCE' | 'APPEND_OTHER' | 'NEW_NOTE' | 'SKIPPED')[] }[];
  /** Bản đúc kết ghi (kind ≠ SKIPPED) tạo trong tuần. */
  lessons: { noteId: string | null }[];
  /** Tiêu đề ghi chú để dựng topNotes. */
  noteTitles: Map<string, string>;
  spawnedCreated: number;
  spawnedDone: number;
}

export interface LoopStats {
  doneEligible: number;
  reflected: number;
  skipped: number;
  pending: number;
  reflectionRate: number | null;
  lessonsWritten: number;
  notesEnriched: number;
  spawnedCreated: number;
  spawnedDone: number;
  topNotes: { id: string; title: string; lessons: number }[];
}

export function computeLoopStats(input: LoopStatsInput): LoopStats {
  let reflected = 0;
  let skipped = 0;
  for (const o of input.eligibleDone) {
    if (o.kinds.some((k) => k !== 'SKIPPED')) reflected += 1;
    else if (o.kinds.length > 0) skipped += 1;
  }
  const doneEligible = input.eligibleDone.length;

  const perNote = new Map<string, number>();
  for (const l of input.lessons) {
    if (l.noteId) perNote.set(l.noteId, (perNote.get(l.noteId) ?? 0) + 1);
  }
  const topNotes = [...perNote.entries()]
    .sort((a, b) => b[1] - a[1] || (input.noteTitles.get(a[0]) ?? '').localeCompare(input.noteTitles.get(b[0]) ?? ''))
    .slice(0, 3)
    .map(([id, lessons]) => ({ id, title: input.noteTitles.get(id) ?? '', lessons }));

  return {
    doneEligible,
    reflected,
    skipped,
    pending: doneEligible - reflected - skipped,
    reflectionRate: doneEligible > 0 ? Math.round((reflected / doneEligible) * 100) : null,
    lessonsWritten: input.lessons.length,
    notesEnriched: perNote.size,
    spawnedCreated: input.spawnedCreated,
    spawnedDone: input.spawnedDone,
    topNotes,
  };
}
