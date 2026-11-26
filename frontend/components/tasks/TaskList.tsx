'use client';

import Link from 'next/link';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, CheckCircle2, ChevronRight, Clock, Flag, Pencil, Repeat } from 'lucide-react';
import { useObjects, useRescheduleWithUndo, useSetStatusWithUndo } from '@/hooks/useObjects';
import { useSpaces } from '@/hooks/useSpaces';
import { dueGroup, formatDue, formatMinutes, relativeDue, type DueGroup } from '@/lib/datetime';
import type { AppObject } from '@/lib/objects-api';
import { fold } from '@/lib/text';
import { recurrenceText } from '@/lib/recurrence-text';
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

export type QuickTaskLens = 'all' | 'late' | 'today' | 'high' | 'done';

const GROUPS: { key: DueGroup; label: string; dotCls: string }[] = [
  { key: 'late', label: 'Quá hạn', dotCls: styles.dotLate },
  { key: 'today', label: 'Hôm nay và mai', dotCls: styles.dotSoon },
  { key: 'week', label: 'Tuần này', dotCls: styles.dotWeek },
  { key: 'later', label: 'Sau này', dotCls: styles.dotLater },
  { key: 'none', label: 'Chưa có hạn', dotCls: styles.dotNone },
];

const PRIORITY: Record<string, { label: string; cls: string }> = {
  URGENT: { label: 'Khẩn cấp', cls: styles.chipRed },
  HIGH: { label: 'Cao', cls: styles.chipWarn },
};

const CHECK_PRIO_CLS: Record<string, string> = {
  URGENT: styles.checkUrgent,
  HIGH: styles.checkHigh,
};

const STATUS_TEXT: Record<string, string> = { IN_PROGRESS: 'Đang làm' };
const PRIORITY_RANK: Record<string, number> = { URGENT: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
const DONE_PAGE = 20;

/**
 * Danh sách việc nhóm theo hạn:
 * - Bấm vòng tròn bên trái (`○`) = Đánh dấu xong / mở lại (kèm thông báo Hoàn tác).
 * - Bấm vào tên việc / thân dòng = Mở khung chi tiết chỉnh sửa (chuẩn UX tự nhiên cho người dùng phổ thông).
 * - Cuối dòng vẫn giữ nút ✎ để truy cập nhanh bằng bàn phím & công cụ hỗ trợ.
 */
export default function TaskList({
  spaceId,
  onOpen,
  query = '',
  priorityFilter = '',
  lens = 'all',
  canAdd = false,
  selecting = false,
}: {
  spaceId?: string;
  onOpen: (id: string) => void;
  query?: string;
  priorityFilter?: string;
  lens?: QuickTaskLens;
  canAdd?: boolean;
  selecting?: boolean;
}) {
  const { data: raw = [], isLoading } = useObjects({
    type: 'TASK',
    ...(spaceId && { spaceId }),
  });

  const q = fold(query.trim());
  const { data: columns = [] } = useColumns(spaceId);
  const columnLabel = (t: AppObject): string | undefined => {
    if (!columns.length) return t.status ? STATUS_TEXT[t.status] : undefined;
    const c = columnOf(t, columns);
    if (!c) return undefined;
    if (c.group === 'IN_PROGRESS') return c.name;
    if (c.group === 'TODO' && c.id !== firstOfGroup(columns, 'TODO')?.id) return c.name;
    return undefined;
  };

  const tasks = useMemo(() => {
    return raw.filter((t) => {
      if (priorityFilter && (t.priority ?? 'MEDIUM') !== priorityFilter) return false;
      if (q && !fold(t.title).includes(q) && !fold(stepsText(t.steps)).includes(q)) return false;
      if (lens === 'late') return t.status !== 'DONE' && t.status !== 'CANCELLED' && dueGroup(t.dueDate) === 'late';
      if (lens === 'today') return t.status !== 'DONE' && t.status !== 'CANCELLED' && dueGroup(t.dueDate) === 'today';
      if (lens === 'high') return t.status !== 'DONE' && t.status !== 'CANCELLED' && (t.priority === 'URGENT' || t.priority === 'HIGH');
      if (lens === 'done') return t.status === 'DONE';
      return true;
    });
  }, [raw, q, priorityFilter, lens]);

  const { data: spaces = [] } = useSpaces();
  const setStatus = useSetStatusWithUndo();
  const reschedule = useRescheduleWithUndo();
  const [showDone, setShowDone] = useState(false);
  const [doneLimit, setDoneLimit] = useState(DONE_PAGE);
  const [showCancelled, setShowCancelled] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const lastPicked = useRef<string | null>(null);

  useEffect(() => {
    if (!selecting) setSelected(new Set());
  }, [selecting]);

  useEffect(() => {
    if (lens === 'done') setShowDone(true);
  }, [lens]);

  const spaceMap = useMemo(() => new Map(spaces.map((s) => [s.id, s])), [spaces]);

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

  // Bấm vòng tròn: đánh dấu xong / mở lại kèm thông báo có Hoàn tác
  const toggleDone = (t: AppObject) => {
    const closed = t.status === 'DONE' || t.status === 'CANCELLED';
    void setStatus(t, closed ? 'TODO' : 'DONE', { toast: true });
  };

  const adder = canAdd && spaceId ? <TaskAdd variant="row" spaceId={spaceId} /> : null;

  const [openSteps, setOpenSteps] = useState<Set<string>>(() => new Set());
  const toggleSteps = (id: string) =>
    setOpenSteps((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  if (isLoading) return <Skeleton height={260} />;

  const hasFilter = !!q || !!priorityFilter || lens !== 'all';
  if (tasks.length === 0) {
    return (
      <div>
        {adder}
        <div className={styles.empty}>
          <span className={styles.emptyIcon} aria-hidden="true">
            <CheckCircle2 size={28} />
          </span>
          <p className={styles.emptyTitle}>
            {hasFilter
              ? 'Không có việc nào khớp bộ lọc hiện tại'
              : spaceId
                ? canAdd
                  ? 'Không gian này chưa có việc nào'
                  : 'Chưa có việc nào'
                : 'Chưa có việc nào trong các Không gian'}
          </p>
          <p className={styles.emptySub}>
            {hasFilter
              ? 'Hãy thử đổi bộ lọc hoặc xoá từ khoá tìm kiếm.'
              : spaceId && canAdd
                ? 'Gõ việc đầu tiên vào ô «Thêm việc» phía trên (ví dụ: Nộp báo cáo thứ 6 17h !cao).'
                : 'Mở một Không gian để thêm và sắp xếp công việc.'}
          </p>
          {!spaceId && !hasFilter && (
            <Link href="/spaces" className={styles.primary}>
              Mở trang Không gian →
            </Link>
          )}
        </div>
      </div>
    );
  }

  const shownDone = lens === 'done' || showDone;
  const shown = [
    ...GROUPS.flatMap((g) => open.filter((t) => dueGroup(t.dueDate) === g.key)),
    ...(shownDone ? done.slice(0, doneLimit) : []),
    ...(showCancelled ? cancelled : []),
  ];

  const pick = (t: AppObject, range: boolean) => {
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
    const firstSpaceId = t.spaceObjects?.[0]?.spaceId;
    const spInfo = firstSpaceId && !spaceId ? spaceMap.get(firstSpaceId) : undefined;
    const label = columnLabel(t);
    const closed = t.status === 'DONE' || t.status === 'CANCELLED';
    const stepsOpen = !selecting && openSteps.has(t.id) && (t.steps?.length ?? 0) > 0;
    const prioCircle = !closed && t.priority ? CHECK_PRIO_CLS[t.priority] ?? '' : '';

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
            <button
              type="button"
              className={`${styles.check} ${prioCircle} ${t.status === 'DONE' ? styles.checked : ''}`}
              aria-label={closed ? 'Mở lại việc' : 'Đánh dấu xong'}
              onClick={() => toggleDone(t)}
            />
          )}

          {/* Bấm vào thân dòng mở khung chi tiết việc (đang Chọn nhiều thì chọn dòng) */}
          <button
            type="button"
            className={styles.main}
            onClick={(e) => (selecting ? pick(t, e.shiftKey) : onOpen(t.id))}
          >
            <span className={styles.title}>{t.title}</span>
            {(label || pr || t.estimatedMinutes || t.recurrence) && (
              <span className={styles.meta}>
                {label && <span className={`${styles.chip} ${styles.chipBlue}`}>{label}</span>}
                {pr && !closed && (
                  <span className={`${styles.chip} ${pr.cls}`}>
                    <Flag size={10} aria-hidden="true" />
                    {pr.label}
                  </span>
                )}
                {t.estimatedMinutes ? (
                  <span className={styles.estBadge}>
                    <Clock size={11} aria-hidden="true" />
                    {formatMinutes(t.estimatedMinutes)}
                  </span>
                ) : null}
                {t.recurrence && (
                  <span className={styles.recur} title={recurrenceText(t.recurrence)} aria-label={`Lặp lại: ${recurrenceText(t.recurrence)}`}>
                    <Repeat size={12} aria-hidden="true" />
                  </span>
                )}
              </span>
            )}
          </button>

          <span className={styles.side}>
            <StepsChip steps={t.steps} expanded={stepsOpen} onClick={selecting ? undefined : () => toggleSteps(t.id)} />
            {!selecting && !closed && dueGroup(t.dueDate) === 'late' && (
              <RescheduleMenu task={{ id: t.id, title: t.title, dueDate: t.dueDate, recurring: !!t.recurrence }} className={styles.moveBtn} />
            )}
            {t.dueDate && (
              <span
                className={`${styles.dueBadge} ${!closed && rel?.tone === 'late' ? styles.dueLate : !closed && rel?.tone === 'soon' ? styles.dueSoon : ''}`}
                title={rel?.text}
              >
                <Calendar size={11} aria-hidden="true" />
                {formatDue(t.dueDate)}
              </span>
            )}
            {spInfo && (
              <span className={styles.spacePill} title={`Không gian: ${spInfo.name}`}>
                <span>{spInfo.icon || '📁'}</span>
                <span className={styles.spacePillName}>{spInfo.name}</span>
              </span>
            )}
            {!selecting && (
              <button type="button" className={styles.editBtn} aria-label={`Sửa «${t.title}»`} title="Mở khung chỉnh sửa" onClick={() => onOpen(t.id)}>
                <Pencil size={14} aria-hidden="true" />
              </button>
            )}
          </span>
        </div>
        {stepsOpen && <TaskRowSteps task={t} onFinish={closed ? undefined : () => void setStatus(t, 'DONE', { toast: true })} />}
      </li>
    );
  };

  return (
    <div className={styles.listRoot}>
      {adder}
      {selecting && selected.size === 0 && <p className={styles.selHint}>Bấm vào dòng để chọn việc · giữ Shift để chọn liền một đoạn.</p>}

      {lens !== 'done' &&
        GROUPS.map((g) => {
          const items = open.filter((t) => dueGroup(t.dueDate) === g.key);
          if (items.length === 0) return null;
          const movable = g.key === 'late' ? items.filter((t) => !t.recurrence) : [];
          return (
            <section key={g.key} className={styles.group} aria-label={g.label}>
              <div className={styles.groupHeader}>
                <span className={`${styles.groupDot} ${g.dotCls}`} aria-hidden="true" />
                <h2 className={`${styles.groupTitle} ${g.key === 'late' ? styles.lateText : ''}`}>{g.label}</h2>
                <span className={styles.countPill}>{items.length}</span>
                {selecting ? (
                  <button type="button" className={styles.groupAction} onClick={() => pickGroup(items)}>
                    {items.every((t) => selected.has(t.id)) ? 'Bỏ chọn nhóm' : 'Chọn cả nhóm'}
                  </button>
                ) : (
                  movable.length > 0 && (
                    <button type="button" className={styles.groupAction} onClick={() => void reschedule(movable, 'today')}>
                      Dời {movable.length === items.length && movable.length > 1 ? 'hết' : `${movable.length} việc`} sang hôm nay
                    </button>
                  )
                )}
              </div>
              <ul className={styles.list}>{items.map(row)}</ul>
            </section>
          );
        })}

      {lens !== 'done' && open.length === 0 && <p className={styles.allClear}>Không còn việc nào đang chờ — mọi thứ đều gọn gàng!</p>}

      {done.length > 0 && (
        <section className={styles.group}>
          <button
            type="button"
            className={styles.foldBtn}
            onClick={() => setShowDone((v) => !v)}
            aria-expanded={shownDone}
          >
            <ChevronRight size={14} className={`${styles.chevron} ${shownDone ? styles.chevronOpen : ''}`} aria-hidden="true" />
            <span>Xong gần đây</span>
            <span className={styles.countPill}>{done.length}</span>
          </button>
          {shownDone && <ul className={styles.list}>{done.slice(0, doneLimit).map(row)}</ul>}
          {shownDone && done.length > doneLimit && (
            <button type="button" className={styles.moreBtn} onClick={() => setDoneLimit((n) => n + DONE_PAGE)}>
              Xem thêm ({done.length - doneLimit} việc nữa)
            </button>
          )}
        </section>
      )}

      {cancelled.length > 0 && lens !== 'done' && (
        <section className={styles.group}>
          <button
            type="button"
            className={styles.foldBtn}
            onClick={() => setShowCancelled((v) => !v)}
            aria-expanded={showCancelled}
          >
            <ChevronRight size={14} className={`${styles.chevron} ${showCancelled ? styles.chevronOpen : ''}`} aria-hidden="true" />
            <span>Đã huỷ</span>
            <span className={styles.countPill}>{cancelled.length}</span>
          </button>
          {showCancelled && <ul className={styles.list}>{cancelled.map(row)}</ul>}
        </section>
      )}

      {selecting && selectedTasks.length > 0 && <BulkBar tasks={selectedTasks} spaceId={spaceId} onClear={() => setSelected(new Set())} />}
    </div>
  );
}
