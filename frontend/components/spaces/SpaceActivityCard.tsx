'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Flame } from 'lucide-react';
import { getActivityReport, type ActivityDay, type SpaceActivityReport } from '@/lib/reports-api';
import styles from './SpaceOverview.module.css';

const FETCH_WEEKS = 4;
const DAYS_SHOWN = 14;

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

export function useSpaceActivity(spaceId: string) {
  return useQuery<SpaceActivityReport>({
    queryKey: ['reports', 'activity', FETCH_WEEKS, spaceId],
    queryFn: () => getActivityReport(FETCH_WEEKS, spaceId),
    enabled: !!spaceId,
  });
}

/** Biểu đồ cột xếp chồng 14 ngày gần nhất theo loại hoạt động thực: Việc xong · Ghi chú · Tập trung · Ôn thẻ. */
export default function SpaceActivityCard({ spaceId }: { spaceId: string }) {
  const { data } = useSpaceActivity(spaceId);

  const { windowDays, maxTotal, sums } = useMemo(() => {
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
      if (d.total > max) max = d.total;
      tasks += d.tasksCompleted;
      notes += d.notesTouched;
      minutes += d.minutes;
      reviews += d.reviews;
    }
    return { windowDays: slice, maxTotal: max, sums: { tasks, notes, minutes, reviews } };
  }, [data]);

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
        <Link href={`/reports?only=${spaceId}`} className={styles.link}>
          Báo cáo tuần →
        </Link>
      </div>

      {!data ? (
        <div className={styles.muted}>Đang tải hoạt động…</div>
      ) : (
        <>
          <div className={styles.stackChart} role="img" aria-label={`Biểu đồ hoạt động ${DAYS_SHOWN} ngày qua`}>
            {windowDays.map((d, idx) => {
              const focusUnits = d.minutes > 0 ? Math.max(1, Math.round(d.minutes / 25)) : 0;
              const isToday = d.date === today;
              const barPct = d.total > 0 ? Math.max(14, Math.round((d.total / maxTotal) * 100)) : 0;
              const showLabel = isToday || idx === 0 || idx === 6 || idx === windowDays.length - 1;
              return (
                <div key={d.date} className={`${styles.barCol} ${isToday ? styles.barColToday : ''}`} title={dayTooltip(d)}>
                  <div className={styles.barTrack}>
                    {d.total > 0 ? (
                      <div className={styles.barStack} style={{ height: `${barPct}%` }}>
                        {d.reviews > 0 && <span className={styles.barReviews} style={{ flexGrow: d.reviews }} />}
                        {focusUnits > 0 && <span className={styles.barFocus} style={{ flexGrow: focusUnits }} />}
                        {d.notesTouched > 0 && <span className={styles.barNotes} style={{ flexGrow: d.notesTouched }} />}
                        {d.tasksCompleted > 0 && <span className={styles.barTasks} style={{ flexGrow: d.tasksCompleted }} />}
                      </div>
                    ) : (
                      <div className={styles.barIdle} />
                    )}
                  </div>
                  <span className={styles.barAxis}>{showLabel ? (isToday ? 'Nay' : shortDate(d.date)) : ''}</span>
                </div>
              );
            })}
          </div>

          <div className={styles.stackLegend}>
            <span>
              <i className={styles.dotDone} /> {sums.tasks} việc xong
            </span>
            <span>
              <i className={styles.dotNote} /> {sums.notes} ghi chú
            </span>
            <span>
              <i className={styles.dotProg} /> {sums.minutes} phút
            </span>
            <span>
              <i className={styles.dotReview} /> {sums.reviews} thẻ ôn
            </span>
          </div>
        </>
      )}
    </section>
  );
}
