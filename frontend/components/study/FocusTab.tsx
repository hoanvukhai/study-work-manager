'use client';

import React from 'react';
import Pomodoro from '@/components/study/Pomodoro';
import { useStudyStats } from '@/hooks/useStudy';
import { useScope } from '@/lib/scope-context';
import styles from '@/components/study/Study.module.css';

/** Tab «Tập trung» của khu Thời gian: đồng hồ Pomodoro và số phút tập trung đã ghi. */
export default function FocusTab() {
  const { spaceId } = useScope();
  const { data: stats } = useStudyStats({ spaceId });
  return (
    <div className={styles.page}>
      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statValue}>{stats ? stats.minutesWeek : '–'}</div>
          <div className={styles.statLabel}>Phút tập trung 7 ngày qua</div>
        </div>
      </div>
      <Pomodoro />
    </div>
  );
}
