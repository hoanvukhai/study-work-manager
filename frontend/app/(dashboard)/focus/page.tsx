'use client';

import React from 'react';
import PageHead from '@/components/layout/PageHead';
import Pomodoro from '@/components/study/Pomodoro';
import { useStudyStats } from '@/hooks/useStudy';
import { useScope } from '@/lib/scope-context';
import styles from '@/components/study/Study.module.css';

/** Tập trung: đồng hồ Pomodoro và số phút tập trung đã ghi, tách riêng khỏi Ôn tập. */
export default function FocusPage() {
  const { spaceId } = useScope();
  const { data: stats } = useStudyStats({ spaceId });
  return (
    <div>
      <PageHead title="Tập trung" sub="Bấm giờ làm một việc, thời gian thật được ghi lại vào báo cáo tuần." />
      <div className={styles.page}>
        <div className={styles.statsGrid}>
          <div className={styles.statCard}>
            <div className={styles.statValue}>{stats ? stats.minutesWeek : '–'}</div>
            <div className={styles.statLabel}>Phút tập trung 7 ngày qua</div>
          </div>
        </div>
        <Pomodoro />
      </div>
    </div>
  );
}
