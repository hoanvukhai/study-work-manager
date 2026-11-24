'use client';

import Link from 'next/link';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pencil, Repeat, Target } from 'lucide-react';
import { useObjects, useRescheduleWithUndo, useSetStatusWithUndo } from '@/hooks/useObjects';
import { useSpaces } from '@/hooks/useSpaces';
import { dueGroup, formatDue, formatMinutes, relativeDue, type DueGroup } from '@/lib/datetime';
import type { AppObject } from '@/lib/objects-api';
import { fold } from '@/lib/text';
import { recurrenceText } from '@/lib/recurrence-text';
import { featureOn } from '@/lib/features';
import StepsChip from './StepsChip';
import TaskRowSteps from './TaskRowSteps';
import RescheduleMenu from './RescheduleMenu';
import BulkBar from './BulkBar';
import { useColumns } from '@/hooks/useColumns';
import { columnOf, firstOfGroup } from '@/lib/columns-api';
import TaskAdd from '@/components/capture/TaskAdd';
import { stepsText } from '@/lib/steps';
import { Skeleton } from '@/components/ui/Skeleton';
import styles from './Tasks.module.css';

const GROUPS: { key: DueGroup; label: string }[] = [
  { key: 'late', label: 'Quá hạn' },
  { key: 'today', label: 'Hôm nay và mai' },
  { key: 'week', label: 'Tuần này' },
  { key: 'later', label: 'Sau này' },
  { key: 'none', label: 'Chưa có hạn' },
];
const PRIORITY: Record<string, { label: string; cls: string }> = {
  URGENT: { label: 'Khẩn cấp', cls: styles.chipRed },
  HIGH: { label: 'Cao', cls: styles.chipWarn },
};
const STATUS_TEXT: Record<string, string> = { IN_PROGRESS: 'Đang làm' };
/** Cùng hạn thì việc ưu tiên cao lên trước. */
const PRIORITY_RANK: Record<string, number> = { URGENT: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
const DONE_PAGE = 20;

/**
 * Danh sách việc nhóm theo hạn (cách xem mặc định của trang Việc). Trong nhóm: hạn sớm trước, cùng hạn thì ưu tiên cao
 * trước, rồi việc mới thêm. Ô tìm không phân biệt dấu (gõ «chuong» ra «Chương»), tìm cả tên lẫn các bước.
 * Cuối danh sách: «Xong gần đây» (20 việc một lượt, «Xem thêm») và «Đã huỷ», gập sẵn.
 * Chế độ chọn nhiều (`selecting`, nút «Chọn nhiều» ở trang): bấm vào việc để chọn, Shift để chọn liền một đoạn,
 * «Chọn cả nhóm» ở đầu nhóm; thanh thao tác hiện ở dưới (24/11).
 */
export default function TaskList({
  spaceId,
  onOpen,
  query = '',
  canAdd = false,
  selecting = false,
}: {
  spaceId?: string;
  onOpen: (id: string) => void;
  query?: string;
  /** Được thêm việc ở đây: chỉ khi đang ở trong Không gian (plan/12 7.3). */
  canAdd?: boolean;
  /** Đang ở chế độ chọn nhiều việc. */
  selecting?: boolean;
}) {
  const { data: raw = [], isLoading } = useObjects({
    type: 'TASK',
    plain: true, // Mốc có trang riêng
    ...(spaceId && { spaceId }),
  });
  const q = fold(query.trim());
  // Cột tự đặt của Không gian (QD-49): việc ở cột riêng thì ghi tên cột thay cho «Đang làm»
  const { data: columns = [] } = useColumns(spaceId);
  const columnLabel = (t: AppObject): string | undefined => {
    if (!columns.length) return t.status ? STATUS_TEXT[t.status] : undefined;
    const c = columnOf(t, columns);
    if (!c) return undefined;
    if (c.group === 'IN_PROGRESS') return c.name;
    if (c.group === 'TODO' && c.id !== firstOfGroup(columns, 'TODO')?.id) return c.name;
    return undefined;
  };
  const tasks = q ? raw.filter((t) => fold(t.title).includes(q) || fold(stepsText(t.steps)).includes(q)) : raw;
  const { data: spaces = [] } = useSpaces();
  const setStatus = useSetStatusWithUndo();
  const reschedule = useRescheduleWithUndo();
  const [showDone, setShowDone] = useState(false);
  const [doneLimit, setDoneLimit] = useState(DONE_PAGE);
  const [showCancelled, setShowCancelled] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const lastPicked = useRef<string | null>(null);
  // Thôi chọn thì bỏ hết dấu chọn
  useEffect(() => {
    if (!selecting) setSelected(new Set());
  }, [selecting]);

  const spaceIcon = useMemo(() => new Map(spaces.map((s) => [s.id, s.icon])), [spaces]);
  // Tên mốc cạnh việc chỉ khi Không gian của việc đang bật Mốc (24/11)
  const milestonesOn = useMemo(() => new Map(spaces.map((s) => [s.id, featureOn(s.settings, 'enableMilestones')])), [spaces]);

  const { open, done, cancelled } = useMemo(() => {
    const open: AppObject[] = [];
    const done: AppObject[] = [];
    const cancelled: AppObject[] = [];
    for (const t of tasks) (t.status === 'CANCELLED' ? cancelled : t.status === 'DONE' ? done : open).push(t);
    const rank = (t: AppObject) => (t.priority ? (PRIORITY_RANK[t.priority] ?? 4) : 4);
    const byDue = (a: AppObject, b: AppObject) =>
      (a.dueDate ?? '9').localeCompare(b.dueDate ?? '9') || rank(a) - rank(b) || (b.createdAt ?? '').localeCompare(a.createdAt ?? '');
    open.sort(byDue);
    const recent = (a: AppObject, b: AppObject) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? '');
    done.sort(recent);
    cancelled.sort(recent);
    return { open, done, cancelled };
  }, [tasks]);

  // Tick xong / mở lại (cả việc đã huỷ), hoàn tác được bằng ↶ hoặc Ctrl+Z
  const toggle = (t: AppObject) => void setStatus(t, t.status === 'DONE' || t.status === 'CANCELLED' ? 'TODO' : 'DONE');

  // Dòng thêm việc nằm ngay đầu danh sách (plan/12 «Thêm theo khu»): gõ, Enter, gõ tiếp
  const adder = canAdd && spaceId ? <TaskAdd variant="row" spaceId={spaceId} /> : null;

  /** Việc đang thả các bước xuống (QD-81). */
  const [openSteps, setOpenSteps] = useState<Set<string>>(() => new Set());
  const toggleSteps = (id: string) =>
    setOpenSteps((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  if (isLoading) return <Skeleton height={260} />;
  if (tasks.length === 0) {
    return (
      <div>
        {adder}
        <div className={styles.empty}>
          <p>
            {q
              ? 'Không có việc nào khớp.'
              : spaceId
                ? canAdd
                  ? 'Không gian này chưa có việc nào. Gõ việc đầu tiên vào ô phía trên.'
                  : 'Không gian này chưa có việc nào.'
                : 'Chưa có việc nào. Việc được thêm bên trong từng Không gian.'}
          </p>
          {!spaceId && (
            <Link href="/spaces" className={styles.primary}>
              Mở trang Không gian →
            </Link>
          )}
        </div>
      </div>
    );
  }

  // Thứ tự đang hiện trên trang (để Shift chọn liền một đoạn)
  const shown = [
    ...GROUPS.flatMap((g) => open.filter((t) => dueGroup(t.dueDate) === g.key)),
    ...(showDone ? done.slice(0, doneLimit) : []),
    ...(showCancelled ? cancelled : []),
  ];
  const pick = (t: AppObject, range: boolean) => {
    // Đọc việc bấm trước NGAY BÂY GIỜ: hàm cập nhật của setSelected chạy sau, lúc đó lastPicked đã là việc này
    const from = range ? lastPicked.current : null;
    const ids = shown.map((x) => x.id);
    setSelected((s) => {
      const n = new Set(s);
      const on = !s.has(t.id);
      const a = from ? ids.indexOf(from) : -1;
      const b = ids.indexOf(t.id);
      const span = a >= 0 && b >= 0 ? ids.slice(Math.min(a, b), Math.max(a, b) + 1) : [t.id];
      for (const id of span) {
        if (on) n.add(id);
        else n.delete(id);
      }
      return n;
    });
    lastPicked.current = t.id;
  };
  const pickGroup = (items: AppObject[]) =>
    setSelected((s) => {
      const n = new Set(s);
      const all = items.every((t) => s.has(t.id));
      for (const t of items) {
        if (all) n.delete(t.id);
        else n.add(t.id);
      }
      return n;
    });
  const selectedTasks = tasks.filter((t) => selected.has(t.id));

  const row = (t: AppObject) => {
    const rel = relativeDue(t.dueDate);
    const pr = t.priority ? PRIORITY[t.priority] : null;
    const firstSpace = t.spaceObjects?.[0]?.spaceId;
    const label = columnLabel(t);
    const closed = t.status === 'DONE' || t.status === 'CANCELLED';
    const ms = t.milestone && firstSpace && milestonesOn.get(firstSpace) ? t.milestone : null;
    const stepsOpen = !selecting && openSteps.has(t.id) && (t.steps?.length ?? 0) > 0;
    return (
      <li key={t.id} className={styles.item}>
        <div className={`${styles.row} ${closed ? styles.rowDone : ''} ${selecting && selected.has(t.id) ? styles.rowSel : ''}`}>
          {selecting ? (
            <input
              type="checkbox"
              className={styles.selBox}
              checked={selected.has(t.id)}
              onChange={() => undefined}
              onClick={(e) => pick(t, e.shiftKey)}
              aria-label={`Chọn «${t.title}»`}
            />
          ) : (
            <button type="button" className={`${styles.check} ${t.status === 'DONE' ? styles.checked : ''}`} aria-label={closed ? 'Mở lại việc' : 'Đánh dấu xong'} onClick={() => toggle(t)} />
          )}
          {/* Bấm vào dòng là tick xong / mở lại (QD-81), có thông báo kèm Hoàn tác; sửa thì bấm ✎ cuối dòng */}
          <button
            type="button"
            className={styles.main}
            title={selecting ? undefined : closed ? 'Bấm để mở lại việc' : 'Bấm để đánh dấu xong'}
            onClick={(e) => (selecting ? pick(t, e.shiftKey) : void setStatus(t, closed ? 'TODO' : 'DONE', { toast: true }))}
          >
            <span className={styles.title}>{t.title}</span>
            <span className={styles.meta}>
              {label && <span className={`${styles.chip} ${styles.chipBlue}`}>{label}</span>}
              {ms && (
                <span className={`${styles.chip} ${styles.msChip}`} title={`Mốc: ${ms.title}`}>
                  <Target size={11} aria-hidden="true" />
                  <span>{ms.title}</span>
                </span>
              )}
              {pr && <span className={`${styles.chip} ${pr.cls}`}>{pr.label}</span>}
              {t.estimatedMinutes ? <span className={styles.muted}>{formatMinutes(t.estimatedMinutes)}</span> : null}
              {t.recurrence && (
                <span className={styles.recur} title={recurrenceText(t.recurrence)} aria-label={`Lặp lại: ${recurrenceText(t.recurrence)}`}>
                  <Repeat size={12} aria-hidden="true" />
                </span>
              )}
            </span>
          </button>
          <span className={styles.side}>
            {/* Các bước: bấm nhãn x/y để thả xuống ngay dưới dòng (QD-81) */}
            <StepsChip steps={t.steps} expanded={stepsOpen} onClick={selecting ? undefined : () => toggleSteps(t.id)} />
            {!selecting && !closed && dueGroup(t.dueDate) === 'late' && (
              <RescheduleMenu task={{ id: t.id, title: t.title, dueDate: t.dueDate, recurring: !!t.recurrence }} className={styles.moveBtn} />
            )}
            {t.dueDate && (
              <span className={rel?.tone === 'late' ? styles.late : rel?.tone === 'soon' ? styles.soon : ''} title={rel?.text}>
                {formatDue(t.dueDate)}
              </span>
            )}
            {firstSpace && !spaceId && <span className={styles.space}>{spaceIcon.get(firstSpace) ?? '📁'}</span>}
            {!selecting && (
              <button type="button" className={styles.editBtn} aria-label={`Sửa «${t.title}»`} title="Mở khung chỉnh sửa" onClick={() => onOpen(t.id)}>
                <Pencil size={15} aria-hidden="true" />
              </button>
            )}
          </span>
        </div>
        {stepsOpen && <TaskRowSteps task={t} onFinish={closed ? undefined : () => void setStatus(t, 'DONE', { toast: true })} />}
      </li>
    );
  };

  return (
    <div>
      {adder}
      {selecting && selected.size === 0 && <p className={styles.selHint}>Bấm vào việc để chọn; giữ Shift để chọn liền một đoạn.</p>}
      {GROUPS.map((g) => {
        const items = open.filter((t) => dueGroup(t.dueDate) === g.key);
        if (items.length === 0) return null;
        // Dời cả nhóm quá hạn sang hôm nay (việc lặp thì từng việc «Bỏ qua lần này», không dời)
        const movable = g.key === 'late' ? items.filter((t) => !t.recurrence) : [];
        return (
          <section key={g.key} className={styles.group} aria-label={g.label}>
            <h2 className={`${styles.groupTitle} ${g.key === 'late' ? styles.late : ''}`}>
              {g.label} <span className={styles.count}>{items.length}</span>
              {selecting ? (
                <button type="button" className={styles.groupAction} onClick={() => pickGroup(items)}>
                  {items.every((t) => selected.has(t.id)) ? 'Bỏ chọn nhóm' : 'Chọn cả nhóm'}
                </button>
              ) : movable.length > 0 && (
                <button type="button" className={styles.groupAction} onClick={() => void reschedule(movable, 'today')}>
                  Dời {movable.length === items.length && movable.length > 1 ? 'hết' : `${movable.length} việc`} sang hôm nay
                </button>
              )}
            </h2>
            <ul className={styles.list}>{items.map(row)}</ul>
          </section>
        );
      })}
      {open.length === 0 && <p className={styles.muted}>Không còn việc nào đang chờ. </p>}
      {done.length > 0 && (
        <section className={styles.group}>
          <button type="button" className={styles.foldBtn} onClick={() => setShowDone((v) => !v)} aria-expanded={showDone}>
            {showDone ? '▾' : '▸'} Xong gần đây <span className={styles.count}>{done.length}</span>
          </button>
          {showDone && <ul className={styles.list}>{done.slice(0, doneLimit).map(row)}</ul>}
          {showDone && done.length > doneLimit && (
            <button type="button" className={styles.moreBtn} onClick={() => setDoneLimit((n) => n + DONE_PAGE)}>
              Xem thêm ({done.length - doneLimit} việc nữa)
            </button>
          )}
        </section>
      )}
      {cancelled.length > 0 && (
        <section className={styles.group}>
          <button type="button" className={styles.foldBtn} onClick={() => setShowCancelled((v) => !v)} aria-expanded={showCancelled}>
            {showCancelled ? '▾' : '▸'} Đã huỷ <span className={styles.count}>{cancelled.length}</span>
          </button>
          {showCancelled && <ul className={styles.list}>{cancelled.map(row)}</ul>}
        </section>
      )}
      {selecting && selectedTasks.length > 0 && <BulkBar tasks={selectedTasks} spaceId={spaceId} onClear={() => setSelected(new Set())} />}
    </div>
  );
}
