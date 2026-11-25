'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Flame } from 'lucide-react';
import { getActivityReport, type ActivityDay, type SpaceActivityReport } from '@/lib/reports-api';
import styles from './SpaceOverview.module.css';

const FETCH_WEEKS = 4;
const DAYS_SHOWN = 14;

type ActivityFilter = 'all' | 'tasks' | 'notes' | 'focus' | 'reviews';

function shortDate(isoDay: string): string {
  const [, m, d] = isoDay.split('-');
  return `${d}/${m}`;
}

function dayTooltip(d: ActivityDay): string {
  const [y, m, day] = d.date.split('-');
  const label = `${day}/${m}/${y}`;
  const parts: string[] = [];
  if (d.tasksCompleted > 0) parts.push(`${d.tasksCompleted} việc xong`);
  if (d.notesTouched > 0) parts.push(`${d.notesTouched} ghi chú`);
  if (d.minutes > 0) parts.push(`${d.minutes} phút tập trung`);
  if (d.reviews > 0) parts.push(`${d.reviews} thẻ ôn`);
  return parts.length > 0 ? `${label}: ${parts.join(' · ')}` : `${label}: Chưa có hoạt động`;
}

function valueOf(d: ActivityDay, filter: ActivityFilter): number {
  switch (filter) {
    case 'tasks':
      return d.tasksCompleted;
    case 'notes':
      return d.notesTouched;
    case 'focus':
      return d.minutes;
    case 'reviews':
      return d.reviews;
    default:
      return d.total;
  }
}

export function useSpaceActivity(spaceId: string) {
  return useQuery<SpaceActivityReport>({
    queryKey: ['reports', 'activity', FETCH_WEEKS, spaceId],
    queryFn: () => getActivityReport(FETCH_WEEKS, spaceId),
    enabled: !!spaceId,
  });
}

/**
 * Biểu đồ hoạt động 14 ngày dùng 1 tông màu thống nhất theo Không gian (--space-accent)
 * kèm bộ lọc nhanh theo loại hoạt động (Tất cả · Việc · Ghi chú · Tập trung · Ôn thẻ).
 */
export default function SpaceActivityCard({
  spaceId,
  showFocus = false,
  showReview = false,
}: {
  spaceId: string;
  showFocus?: boolean;
  showReview?: boolean;
}) {
  const { data } = useSpaceActivity(spaceId);
  const [filter, setFilter] = useState<ActivityFilter>('all');

  const tabs = useMemo(() => {
    const list: { id: ActivityFilter; label: string }[] = [
      { id: 'all', label: 'Tất cả' },
      { id: 'tasks', label: 'Việc' },
      { id: 'notes', label: 'Ghi chú' },
    ];
    if (showFocus) list.push({ id: 'focus', label: 'Tập trung' });
    if (showReview) list.push({ id: 'reviews', label: 'Ôn thẻ' });
    return list;
  }, [showFocus, showReview]);

  const activeFilter: ActivityFilter = tabs.some((t) => t.id === filter) ? filter : 'all';

  const { windowDays, maxVal, sums } = useMemo(() => {
    const all = data?.days ?? [];
    const today = data?.today ?? '';
    const uptoToday = today ? all.filter((d) => d.date <= today) : all;
    const slice = uptoToday.slice(-DAYS_SHOWN);
    let max = 1;
    let tasks = 0;
    let notes = 0;
    let minutes = 0;
    let reviews = 0;
    for (const d of slice) {
      const v = valueOf(d, activeFilter);
      if (v > max) max = v;
      tasks += d.tasksCompleted;
      notes += d.notesTouched;
      minutes += d.minutes;
      reviews += d.reviews;
    }
    return { windowDays: slice, maxVal: max, sums: { tasks, notes, minutes, reviews } };
  }, [data, activeFilter]);

  const today = data?.today ?? '';

  return (
    <section className={`${styles.card} ${styles.activityCard}`} aria-label="Hoạt động 14 ngày">
      <div className={styles.cardHead}>
        <div className={styles.cardTitleGroup}>
          <h2>Hoạt động 14 ngày</h2>
          {data && data.currentStreak > 0 && (
            <span className={styles.streakPill} title={`Chuỗi dài nhất: ${data.longestStreak} ngày`}>
              <Flame size={12} aria-hidden="true" />
              Chuỗi {data.currentStreak} ngày
            </span>
          )}
        </div>
        <div className={styles.activityRight}>
          <div className={styles.filterPills} role="tablist" aria-label="Lọc loại hoạt động">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={activeFilter === t.id}
                className={`${styles.filterPill} ${activeFilter === t.id ? styles.filterPillActive : ''}`}
                onClick={() => setFilter(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
          <Link href={`/reports?only=${spaceId}`} className={styles.link}>
            Báo cáo tuần →
          </Link>
        </div>
      </div>

      {!data ? (
        <div className={styles.muted}>Đang tải hoạt động…</div>
      ) : (
        <>
          <div className={styles.monoChart} role="img" aria-label={`Biểu đồ hoạt động ${DAYS_SHOWN} ngày qua`}>
            {windowDays.map((d, idx) => {
              const v = valueOf(d, activeFilter);
              const isToday = d.date === today;
              const pct = v > 0 ? Math.max(16, Math.round((v / maxVal) * 100)) : 0;
              const showLabel = isToday || idx === 0 || idx === 6 || idx === windowDays.length - 1;
              return (
                <div key={d.date} className={`${styles.barCol} ${isToday ? styles.barColToday : ''}`} title={dayTooltip(d)}>
                  <div className={styles.barStage}>
                    {v > 0 ? <span className={styles.monoBar} style={{ height: `${pct}%` }} /> : <span className={styles.monoTick} />}
                  </div>
                  <span className={styles.barAxis}>{showLabel ? (isToday ? 'Nay' : shortDate(d.date)) : ''}</span>
                </div>
              );
            })}
          </div>

          <div className={styles.activitySummary}>
            <span>{sums.tasks} việc xong</span>
            <span>· {sums.notes} ghi chú</span>
            {showFocus && <span>· {sums.minutes} phút</span>}
            {showReview && <span>· {sums.reviews} thẻ ôn</span>}
          </div>
        </>
      )}
    </section>
  );
}
