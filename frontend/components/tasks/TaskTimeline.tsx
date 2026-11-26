'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CalendarClock } from 'lucide-react';
import { useObjects, useUpdateWithUndo } from '@/hooks/useObjects';
import { useScope } from '@/lib/scope-context';
import type { AppObject, UpdateObjectPayload } from '@/lib/objects-api';
import { addDays, dayKey, daysBetween, shiftIso, shortDay, startOfDay, weekdayShort } from '@/lib/day';
import { formatDue } from '@/lib/datetime';
import { fold } from '@/lib/text';
import { stepsText } from '@/lib/steps';
import { Skeleton } from '@/components/ui/Skeleton';
import styles from './TaskTimeline.module.css';

export type TimelineScale = 'week' | 'month';
type Mode = 'move' | 'start' | 'end';
const CELL: Record<TimelineScale, number> = { week: 36, month: 14 };

interface Drag {
  id: string;
  mode: Mode;
  x0: number;
  delta: number;
  moved: boolean;
}

const closed = (t: AppObject) => t.status === 'DONE' || t.status === 'CANCELLED';
const firstDay = (t: AppObject) => (t.startAt ?? t.dueDate ?? '9');
const byTime = (a: AppObject, b: AppObject) => firstDay(a).localeCompare(firstDay(b)) || (a.dueDate ?? '9').localeCompare(b.dueDate ?? '9');

function clampDelta(t: AppObject, mode: Mode, delta: number): number {
  if (mode === 'move' || !t.startAt || !t.dueDate) return delta;
  const len = Math.max(0, daysBetween(t.startAt, t.dueDate));
  return mode === 'end' ? Math.max(delta, -len) : Math.min(delta, len);
}

interface Props {
  onOpen: (id: string) => void;
  query?: string;
  priorityFilter?: string;
  scale?: TimelineScale;
  showDone?: boolean;
  jumpTodayRef?: React.MutableRefObject<(() => void) | null>;
}

export default function TaskTimeline({
  onOpen,
  query = '',
  priorityFilter = '',
  scale: controlledScale,
  showDone: controlledShowDone,
  jumpTodayRef,
}: Props) {
  const { spaceId } = useScope();
  const [localScale, setLocalScale] = useState<TimelineScale>('week');
  const [localShowDone, setLocalShowDone] = useState(false);

  const standalone = controlledScale === undefined && controlledShowDone === undefined;
  const scale = controlledScale ?? localScale;
  const showDone = controlledShowDone ?? localShowDone;

  const { data: tasks = [], isLoading } = useObjects({ type: 'TASK', spaceId });
  const update = useUpdateWithUndo();
  const [drag, setDrag] = useState<Drag | null>(null);
  const dragged = useRef(false);
  const keyTimer = useRef<number | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const cell = CELL[scale];
  const q = fold(query.trim());

  const shown = useMemo(
    () =>
      tasks
        .filter((t) => {
          if (!t.dueDate || t.status === 'CANCELLED') return false;
          if (!showDone && t.status === 'DONE') return false;
          if (priorityFilter && (t.priority ?? 'MEDIUM') !== priorityFilter) return false;
          if (q && !fold(t.title).includes(q) && !fold(stepsText(t.steps)).includes(q)) return false;
          return true;
        })
        .sort(byTime),
    [tasks, showDone, priorityFilter, q],
  );

  const undated = useMemo(() => tasks.filter((t) => !t.dueDate && !closed(t)).length, [tasks]);

  const range = useMemo(() => {
    const today = startOfDay(Date.now());
    let lo = addDays(today, -7);
    let hi = addDays(today, 28);
    const see = (v: string | null | undefined, pad = 0) => {
      if (!v) return;
      const d = startOfDay(v);
      if (d < lo) lo = d;
      const e = addDays(d, pad);
      if (e > hi) hi = e;
    };
    for (const t of shown) {
      see(t.startAt);
      see(t.dueDate, 7);
    }
    const minLo = addDays(today, -365);
    const maxHi = addDays(today, 730);
    if (lo < minLo) lo = minLo;
    if (hi > maxHi) hi = maxHi;
    lo = addDays(lo, -((lo.getDay() + 6) % 7));
    return { start: lo, days: daysBetween(lo, hi) + 1, today: daysBetween(lo, today) };
  }, [shown]);

  const months = useMemo(() => {
    const out: { key: string; label: string; left: number; span: number }[] = [];
    let i = 0;
    while (i < range.days) {
      const d = addDays(range.start, i);
      const left = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - d.getDate() + 1;
      const span = Math.min(left, range.days - i);
      out.push({ key: `${d.getFullYear()}-${d.getMonth()}`, label: `Tháng ${d.getMonth() + 1}/${d.getFullYear()}`, left: i, span });
      i += span;
    }
    return out;
  }, [range]);

  const jumpToToday = useCallback(() => {
    if (scroller.current) scroller.current.scrollLeft = Math.max(0, (range.today - 3) * cell);
  }, [range.today, cell]);

  useEffect(() => {
    if (jumpTodayRef) jumpTodayRef.current = jumpToToday;
    return () => {
      if (jumpTodayRef) jumpTodayRef.current = null;
    };
  }, [jumpTodayRef, jumpToToday]);

  useEffect(() => {
    jumpToToday();
  }, [jumpToToday, isLoading]);

  const col = (v: string) => daysBetween(range.start, v);

  const commit = (t: AppObject, mode: Mode, d: number) => {
    if (!d || !t.dueDate) return;
    const patch: UpdateObjectPayload =
      mode === 'move'
        ? { dueDate: shiftIso(t.dueDate, d), ...(t.startAt && { startAt: shiftIso(t.startAt, d) }) }
        : mode === 'end'
          ? { dueDate: shiftIso(t.dueDate, d) }
          : { startAt: shiftIso(t.startAt as string, d) };
    const label =
      mode === 'start'
        ? `Đã đổi ngày bắt đầu «${t.title}» sang ${shortDay(patch.startAt as string)}`
        : `Đã dời hạn «${t.title}» sang ${shortDay(patch.dueDate as string)}`;
    void update(t, patch, { label, toast: true });
  };

  const onDown = (e: React.PointerEvent<HTMLButtonElement>, t: AppObject) => {
    if (e.button !== 0) return;
    const edge = (e.target as HTMLElement).dataset.edge as Mode | undefined;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setDrag({ id: t.id, mode: edge ?? 'move', x0: e.clientX, delta: 0, moved: false });
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag || drag.x0 < 0) return;
    const dx = e.clientX - drag.x0;
    const moved = drag.moved || Math.abs(dx) > 4;
    const delta = Math.round(dx / cell);
    if (delta !== drag.delta || moved !== drag.moved) setDrag({ ...drag, delta, moved });
  };
  const onUp = (t: AppObject) => {
    if (!drag || drag.id !== t.id || drag.x0 < 0) return;
    setDrag(null);
    if (!drag.moved) return;
    dragged.current = true;
    commit(t, drag.mode, clampDelta(t, drag.mode, drag.delta));
  };
  const onClick = (t: AppObject) => {
    if (dragged.current) {
      dragged.current = false;
      return;
    }
    onOpen(t.id);
  };
  const onKey = (e: React.KeyboardEvent, t: AppObject) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const mode: Mode = e.shiftKey ? 'end' : 'move';
    const same = drag && drag.id === t.id && drag.mode === mode && drag.x0 < 0;
    const delta = clampDelta(t, mode, (same ? drag.delta : 0) + (e.key === 'ArrowLeft' ? -1 : 1));
    const next: Drag = { id: t.id, mode, x0: -1, delta, moved: true };
    setDrag(next);
    if (keyTimer.current) window.clearTimeout(keyTimer.current);
    keyTimer.current = window.setTimeout(() => {
      keyTimer.current = null;
      setDrag(null);
      commit(t, mode, delta);
    }, 700);
  };

  const bar = (t: AppObject) => {
    const live = drag && drag.id === t.id ? drag : null;
    const d = live ? clampDelta(t, live.mode, live.delta) : 0;
    let s = t.startAt ? col(t.startAt) : null;
    let e = col(t.dueDate as string);
    if (live?.mode === 'move') {
      e += d;
      if (s !== null) s += d;
    } else if (live?.mode === 'end') e += d;
    else if (live?.mode === 'start' && s !== null) s += d;
    if (s !== null && s > e) s = null;
    const late = !closed(t) && new Date(t.dueDate as string).getTime() < Date.now();
    const tone = t.status === 'DONE' ? styles.barDone : late ? styles.barLate : t.priority === 'URGENT' || t.priority === 'HIGH' ? styles.barHigh : '';
    const when = `${t.startAt && s !== null ? `bắt đầu ${shortDay(t.startAt)}, ` : ''}hạn ${formatDue(t.dueDate)}`;
    const common = {
      type: 'button' as const,
      onPointerDown: (ev: React.PointerEvent<HTMLButtonElement>) => onDown(ev, t),
      onPointerMove: onMove,
      onPointerUp: () => onUp(t),
      onPointerCancel: () => setDrag(null),
      onKeyDown: (ev: React.KeyboardEvent) => onKey(ev, t),
      onClick: () => onClick(t),
      'aria-label': `${t.title}: ${when}. Mũi tên trái phải để dời, Shift cộng mũi tên để đổi hạn`,
      title: `${t.title} · ${when}`,
    };
    if (s === null) {
      return <button {...common} className={`${styles.dot} ${tone} ${live ? styles.dragging : ''}`} style={{ left: (e + 0.5) * cell }} />;
    }
    const widthPx = (e - s + 1) * cell - 4;
    return (
      <button {...common} className={`${styles.bar} ${tone} ${live ? styles.dragging : ''}`} style={{ left: s * cell + 2, width: widthPx }}>
        <span className={styles.handle} data-edge="start" aria-hidden="true" />
        {widthPx >= 76 && (
          <span className={styles.barLabel} aria-hidden="true">
            {t.title}
          </span>
        )}
        <span className={styles.handle} data-edge="end" aria-hidden="true" />
      </button>
    );
  };

  if (isLoading) return <Skeleton height={300} />;

  const vars = { '--cell': `${cell}px`, '--days': range.days } as React.CSSProperties;
  return (
    <div>
      {standalone && (
        <div className={styles.toolbar}>
          <div className={styles.seg} role="group" aria-label="Thang thời gian">
            {(['week', 'month'] as TimelineScale[]).map((s) => (
              <button key={s} type="button" aria-pressed={scale === s} className={scale === s ? styles.segOn : ''} onClick={() => setLocalScale(s)}>
                {s === 'week' ? 'Tuần' : 'Tháng'}
              </button>
            ))}
          </div>
          <label className={styles.check}>
            <input type="checkbox" checked={showDone} onChange={(e) => setLocalShowDone(e.target.checked)} /> Hiện việc đã xong
          </label>
          <button type="button" className={styles.link} onClick={jumpToToday}>
            Về hôm nay
          </button>
        </div>
      )}

      {shown.length === 0 ? (
        <div className={styles.empty}>
          <span className={styles.emptyIcon} aria-hidden="true">
            <CalendarClock size={26} />
          </span>
          <p className={styles.emptyTitle}>Chưa có việc nào có hạn để xếp lên dòng thời gian</p>
          <p className={styles.emptySub}>Hãy đặt hạn hoặc ngày bắt đầu cho công việc để theo dõi dải tiến độ trực quan tại đây.</p>
        </div>
      ) : (
        <div className={styles.scroller} ref={scroller} style={vars}>
          <div className={styles.grid}>
            <div className={styles.headRow}>
              <div className={styles.labelCell}>Việc ({shown.length})</div>
              <div className={styles.headChart}>
                {months.map((m) => (
                  <span key={m.key} className={styles.month} style={{ left: m.left * cell, width: m.span * cell }}>
                    {m.span * cell >= 70 ? m.label : ''}
                  </span>
                ))}
                {Array.from({ length: range.days }, (_, i) => {
                  const d = addDays(range.start, i);
                  if (scale === 'month' && d.getDay() !== 1) return null;
                  return (
                    <span key={i} className={`${styles.day} ${i === range.today ? styles.dayToday : ''}`} style={{ left: i * cell, width: cell }} title={dayKey(d)}>
                      {scale === 'week' && <small>{weekdayShort(d)}</small>}
                      {d.getDate()}
                    </span>
                  );
                })}
              </div>
            </div>
            {shown.map((t) => {
              const prioDot = t.status === 'DONE' ? styles.pDone : t.priority === 'URGENT' ? styles.pUrgent : t.priority === 'HIGH' ? styles.pHigh : styles.pNormal;
              return (
                <div key={t.id} className={`${styles.row} ${t.status === 'DONE' ? styles.rowDone : ''}`}>
                  <div className={styles.labelCell}>
                    <span className={`${styles.prioDot} ${prioDot}`} aria-hidden="true" />
                    <button type="button" className={styles.labelBtn} onClick={() => onOpen(t.id)}>
                      {t.title}
                    </button>
                  </div>
                  <div className={styles.chart}>
                    <span className={styles.today} style={{ left: (range.today + 0.5) * cell }} aria-hidden="true" />
                    {bar(t)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {undated > 0 && <p className={styles.note}>Còn {undated} việc chưa đặt hạn nên chưa hiển thị trên dòng thời gian.</p>}
    </div>
  );
}
