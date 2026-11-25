'use client';

import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Flame } from 'lucide-react';
import { getActivityReport, type ActivityDay, type SpaceActivityReport } from '@/lib/reports-api';
import styles from './SpaceOverview.module.css';

const WEEKS_SHOWN = 20;
const DAY_LABELS = ['T2', '', 'T4', '', 'T6', '', 'CN'];

function formatViDate(isoDay: string): string {
  const [y, m, d] = isoDay.split('-');
  return `${d}/${m}/${y}`;
}

function dayTooltip(d: ActivityDay): string {
  const dateLabel = formatViDate(d.date);
  if (d.total === 0) return `${dateLabel}: Chưa có hoạt động`;
  const parts: string[] = [];
  if (d.tasksCompleted > 0) parts.push(`${d.tasksCompleted} việc xong`);
  if (d.minutes > 0) parts.push(`${d.minutes} phút tập trung`);
  if (d.reviews > 0) parts.push(`${d.reviews} lượt ôn thẻ`);
  return `${dateLabel}: ${parts.join(' · ')}`;
}

/**
 * Biểu đồ nhịp độ hoạt động kiểu GitHub trong 20 tuần gần nhất của Không gian.
 * Trả cả `data` ra ngoài qua hook chia sẻ cache React Query với `SpaceOverview`.
 */
export function useSpaceActivity(spaceId: string) {
  return useQuery<SpaceActivityReport>({
    queryKey: ['reports', 'activity', WEEKS_SHOWN, spaceId],
    queryFn: () => getActivityReport(WEEKS_SHOWN, spaceId),
    enabled: !!spaceId,
  });
}

export default function SpaceActivityCard({ spaceId }: { spaceId: string }) {
  const { data } = useSpaceActivity(spaceId);

  const { columns, monthHeaders } = useMemo(() => {
    const days = data?.days ?? [];
    const cols: ActivityDay[][] = [];
    for (let i = 0; i < days.length; i += 7) {
      cols.push(days.slice(i, i + 7));
    }
    const headers: string[] = cols.map(() => '');
    let lastLabeledCol = -3;
    let prevMonth = '';
    for (let c = 0; c < cols.length; c += 1) {
      const first = cols[c][0]?.date;
      if (!first) continue;
      const monthKey = first.slice(0, 7);
      const monthNum = Number(first.slice(5, 7));
      if (c === 0 || (monthKey !== prevMonth && c - lastLabeledCol >= 2)) {
        headers[c] = `Th${monthNum}`;
        lastLabeledCol = c;
      }
      prevMonth = monthKey;
    }
    return { columns: cols, monthHeaders: headers };
  }, [data?.days]);

  const today = data?.today ?? '';
  const levels: Array<0 | 1 | 2 | 3 | 4> = [0, 1, 2, 3, 4];

  return (
    <section className={`${styles.card} ${styles.activityCard}`} aria-label="Nhịp độ hoạt động">
      <div className={styles.cardHead}>
        <div className={styles.cardTitleGroup}>
          <h2>Nhịp độ hoạt động</h2>
          <span className={styles.badgeSub}>{WEEKS_SHOWN} tuần qua</span>
        </div>
        {data && (
          <div className={styles.activityPills}>
            {data.currentStreak > 0 && (
              <span className={styles.streakPill} title={`Chuỗi dài nhất: ${data.longestStreak} ngày`}>
                <Flame size={13} aria-hidden="true" />
                Chuỗi {data.currentStreak} ngày
              </span>
            )}
            <span className={styles.muted}>{data.activeDays} ngày hoạt động</span>
          </div>
        )}
      </div>

      {!data ? (
        <div className={styles.muted}>Đang tải biểu đồ…</div>
      ) : (
        <>
          <div className={styles.hmScroll}>
            <div className={styles.hmWrap}>
              <div className={styles.hmMonths} aria-hidden="true">
                <span />
                {monthHeaders.map((label, idx) => (
                  <span key={idx} className={styles.hmMonthLabel}>
                    {label}
                  </span>
                ))}
              </div>
              <div className={styles.hmGrid}>
                <div className={styles.hmDaysCol} aria-hidden="true">
                  {DAY_LABELS.map((lbl, idx) => (
                    <span key={idx} className={styles.hmDayLabel}>
                      {lbl}
                    </span>
                  ))}
                </div>
                {columns.map((col, colIdx) => (
                  <div key={colIdx} className={styles.hmWeekCol}>
                    {col.map((cell) => {
                      const future = !!today && cell.date > today;
                      return (
                        <span
                          key={cell.date}
                          data-level={cell.level}
                          className={`${styles.hmCell} ${future ? styles.hmFuture : ''}`}
                          title={future ? formatViDate(cell.date) : dayTooltip(cell)}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className={styles.hmFoot}>
            <span className={styles.muted}>
              Tổng: {data.totals.tasksCompleted} việc xong · {data.totals.minutes} phút · {data.totals.reviews} thẻ ôn
            </span>
            <div className={styles.hmLegend} aria-hidden="true">
              <span>Ít</span>
              {levels.map((lv) => (
                <span key={lv} data-level={lv} className={styles.hmCell} />
              ))}
              <span>Nhiều</span>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
