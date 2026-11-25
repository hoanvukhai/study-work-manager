'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useCalendar } from '@/hooks/useViews';
import { formatDue, isoToLocalDateKey, localDateKey } from '@/lib/datetime';
import type { AppObject } from '@/lib/objects-api';
import styles from './SpaceOverview.module.css';

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

/**
 * Widget Lịch thu nhỏ cho Tổng quan Không gian:
 * - Lưới lịch tháng gọn có chấm đánh dấu ngày có sự kiện / hạn việc.
 * - Bấm vào một ngày để xem các mục của ngày đó; mặc định hiện sự kiện sắp tới trong 14 ngày.
 */
export default function SpaceMiniCalendar({
  spaceId,
  calendarHref,
  tasks,
  onOpenObject,
}: {
  spaceId: string;
  calendarHref: string;
  tasks: AppObject[];
  onOpenObject: (id: string) => void;
}) {
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const todayKey = useMemo(() => localDateKey(new Date()), []);
  const year = cursor.getFullYear();
  const month = cursor.getMonth();

  const monthRange = useMemo(() => {
    const from = new Date(year, month, 1);
    const to = new Date(year, month + 1, 0, 23, 59, 59);
    return { from: from.toISOString(), to: to.toISOString() };
  }, [year, month]);

  const upcomingRange = useMemo(() => {
    const now = new Date();
    return { from: now.toISOString(), to: new Date(now.getTime() + 14 * 24 * 3600 * 1000).toISOString() };
  }, []);

  const { data: monthItems = [] } = useCalendar({ ...monthRange, spaceId, expand: true });
  const { data: upcomingItems = [] } = useCalendar({ ...upcomingRange, spaceId, expand: true });

  const { eventDates, taskDates, eventsByDay, tasksByDay } = useMemo(() => {
    const evDates = new Set<string>();
    const tkDates = new Set<string>();
    const evMap = new Map<string, typeof monthItems>();
    const tkMap = new Map<string, AppObject[]>();

    for (const item of monthItems) {
      if (item.type !== 'EVENT' || !item.startAt) continue;
      const key = isoToLocalDateKey(item.startAt);
      if (!key) continue;
      evDates.add(key);
      const list = evMap.get(key) ?? [];
      list.push(item);
      evMap.set(key, list);
    }

    for (const t of tasks) {
      if (t.status === 'DONE' || t.status === 'CANCELLED' || !t.dueDate) continue;
      const key = isoToLocalDateKey(t.dueDate);
      if (!key) continue;
      tkDates.add(key);
      const list = tkMap.get(key) ?? [];
      list.push(t);
      tkMap.set(key, list);
    }
    return { eventDates: evDates, taskDates: tkDates, eventsByDay: evMap, tasksByDay: tkMap };
  }, [monthItems, tasks]);

  const cells = useMemo(() => {
    const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7; // T2 = 0 .. CN = 6
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const list: Array<{ key: string; day: number; outside: boolean }> = [];
    for (let i = 0; i < firstWeekday; i += 1) {
      list.push({ key: `pad-start-${i}`, day: 0, outside: true });
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      const key = localDateKey(new Date(year, month, d));
      list.push({ key, day: d, outside: false });
    }
    return list;
  }, [year, month]);

  const upcoming = useMemo(() => upcomingItems.filter((e) => e.type === 'EVENT' && e.startAt).slice(0, 3), [upcomingItems]);
  const selectedEvents = selectedDay ? eventsByDay.get(selectedDay) ?? [] : [];
  const selectedTasks = selectedDay ? tasksByDay.get(selectedDay) ?? [] : [];

  const shiftMonth = (delta: number) => {
    setSelectedDay(null);
    setCursor((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  };

  return (
    <section className={`${styles.card} ${styles.listCard}`} aria-label="Lịch sắp tới">
      <div className={styles.cardHead}>
        <div className={styles.calHeadLeft}>
          <h2>Lịch</h2>
          <div className={styles.calNav}>
            <button type="button" className={styles.calNavBtn} onClick={() => shiftMonth(-1)} aria-label="Tháng trước" title="Tháng trước">
              <ChevronLeft size={14} />
            </button>
            <span className={styles.calMonth}>
              Th{month + 1}/{year}
            </span>
            <button type="button" className={styles.calNavBtn} onClick={() => shiftMonth(1)} aria-label="Tháng sau" title="Tháng sau">
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
        <Link href={calendarHref} className={styles.link}>
          Xem lịch →
        </Link>
      </div>

      <div className={styles.calGrid}>
        {WEEKDAYS.map((w) => (
          <span key={w} className={styles.calWeekday}>
            {w}
          </span>
        ))}
        {cells.map((c) => {
          if (c.outside) return <span key={c.key} className={styles.calPad} />;
          const isToday = c.key === todayKey;
          const isSelected = c.key === selectedDay;
          const hasEvent = eventDates.has(c.key);
          const hasTask = taskDates.has(c.key);
          return (
            <button
              key={c.key}
              type="button"
              className={`${styles.calDay} ${isToday ? styles.calDayToday : ''} ${isSelected ? styles.calDaySelected : ''}`}
              onClick={() => setSelectedDay((cur) => (cur === c.key ? null : c.key))}
              aria-pressed={isSelected}
            >
              <span>{c.day}</span>
              {(hasEvent || hasTask) && (
                <span className={styles.calDots} aria-hidden="true">
                  {hasEvent && <i className={styles.calDotEvent} />}
                  {hasTask && <i className={styles.calDotTask} />}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className={styles.calFeed}>
        {selectedDay ? (
          <>
            <div className={styles.calFeedHead}>
              <span>Ngày {selectedDay.split('-').reverse().slice(0, 2).join('/')}</span>
              <button type="button" className={styles.calResetBtn} onClick={() => setSelectedDay(null)}>
                Sắp tới
              </button>
            </div>
            {selectedEvents.length === 0 && selectedTasks.length === 0 ? (
              <p className={styles.emptyText}>Không có lịch hay việc đến hạn.</p>
            ) : (
              <>
                {selectedEvents.slice(0, 2).map((e) => (
                  <button key={e.id} type="button" className={styles.calItem} onClick={() => onOpenObject(e.seriesId ?? e.id)}>
                    <i className={styles.calDotEvent} />
                    <span className={styles.rowTitle}>{e.title}</span>
                  </button>
                ))}
                {selectedTasks.slice(0, 2).map((t) => (
                  <button key={t.id} type="button" className={styles.calItem} onClick={() => onOpenObject(t.id)}>
                    <i className={styles.calDotTask} />
                    <span className={styles.rowTitle}>{t.title}</span>
                  </button>
                ))}
              </>
            )}
          </>
        ) : upcoming.length === 0 ? (
          <p className={styles.emptyText}>Hai tuần tới chưa có lịch.</p>
        ) : (
          upcoming.map((e) => (
            <button key={e.id} type="button" className={styles.calItem} onClick={() => onOpenObject(e.seriesId ?? e.id)}>
              <i className={styles.calDotEvent} />
              <span className={styles.rowTitle}>{e.title}</span>
              <span className={styles.muted}>{formatDue(e.startAt)}</span>
            </button>
          ))
        )}
      </div>
    </section>
  );
}
