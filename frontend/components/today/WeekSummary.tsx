'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { getWeeklyReport } from '@/lib/reports-api';
import { localDateKey } from '@/lib/datetime';
import styles from './Today.module.css';

function Delta({ n }: { n: number }) {
  if (n === 0) return null;
  return <em className={n > 0 ? styles.up : styles.down}>{n > 0 ? `+${n}` : n} so với tuần trước</em>;
}

/**
 * Khối «Tuần này» (plan/12 7.6): tóm tắt báo cáo tuần. Ở Trang chủ là mọi Không gian;
 * ở Tổng quan truyền `spaceId` để chỉ tính Không gian đó, bấm sang trang báo cáo đã lọc sẵn.
 */
export default function WeekSummary({ spaceId, className }: { spaceId?: string; className?: string }) {
  const { data } = useQuery({ queryKey: ['reports', 'weekly', 0, spaceId ?? null], queryFn: () => getWeeklyReport(0, spaceId) });
  const today = localDateKey(new Date());
  const max = Math.max(1, ...(data?.days ?? []).map((d) => d.tasksCompleted + d.reviews));

  return (
    <section className={className ?? styles.card} aria-label="Tuần này">
      <div className={styles.cardHead}>
        <h2>Tuần này</h2>
        <Link href={spaceId ? `/reports?only=${spaceId}` : '/reports'} className={styles.link}>
          Báo cáo tuần →
        </Link>
      </div>
      {!data ? (
        <div className={styles.muted}>Đang tải…</div>
      ) : (
        <>
          <div className={styles.metrics}>
            <div>
              <strong>{data.tasks.completed}</strong>
              <span>việc xong</span>
              <Delta n={data.vsPreviousWeek.tasksCompleted} />
            </div>
            <div>
              <strong>{data.study.minutes}</strong>
              <span>phút tập trung</span>
            </div>
            <div>
              <strong>{data.study.reviews}</strong>
              <span>thẻ đã ôn</span>
            </div>
          </div>
          <div className={styles.bars} aria-hidden>
            {data.days.map((d) => (
              <span
                key={d.date}
                className={d.date === today ? styles.barToday : undefined}
                style={{ height: `${Math.max(8, Math.round(((d.tasksCompleted + d.reviews) / max) * 100))}%` }}
                title={`${d.date.split('-').reverse().slice(0, 2).join('/')}: ${d.tasksCompleted} việc, ${d.reviews} thẻ`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
