'use client';

import React from 'react';
import Link from 'next/link';
import Pomodoro from '@/components/study/Pomodoro';
import { useSessions, useStudyStats } from '@/hooks/useStudy';
import { useScope } from '@/lib/scope-context';
import { useItemOpener } from '@/components/objects/ItemOpener';
import styles from '@/components/study/Study.module.css';

function formatTimeRange(createdAt: string, minutes: number): string {
  const end = new Date(createdAt);
  if (Number.isNaN(end.getTime())) return '';
  const start = new Date(end.getTime() - minutes * 60_000);
  const fmt = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  return `${fmt(start)}–${fmt(end)}`;
}

/** Tab «Tập trung» của khu Thời gian: đồng hồ Pomodoro, thống kê và danh sách phiên hôm nay. */
export default function FocusTab() {
  const { spaceId, href } = useScope();
  const { openItem } = useItemOpener();
  const { data: stats } = useStudyStats({ spaceId });
  const { data: sessions } = useSessions({ spaceId });

  const todayMinutes = (sessions ?? []).reduce((sum, s) => sum + s.minutes, 0);
  const sessionCount = sessions?.length ?? 0;

  return (
    <div className={styles.page}>
      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statValue}>{sessions ? `${todayMinutes} phút` : '–'}</div>
          <div className={styles.statLabel}>{sessions ? `Hôm nay · ${sessionCount} phiên` : 'Hôm nay'}</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statValue}>{stats ? stats.minutesWeek : '–'}</div>
          <div className={styles.statLabel}>Phút tập trung 7 ngày qua</div>
        </div>
      </div>
      <div className={styles.mainGrid}>
        <Pomodoro />
        <section className={styles.panel} aria-label="Phiên hôm nay">
          <div className={styles.panelTitle}>Phiên hôm nay</div>
          {!sessions || sessions.length === 0 ? (
            <div className={styles.emptyHint}>{sessions ? 'Chưa có phiên nào hôm nay.' : 'Đang tải…'}</div>
          ) : (
            <ul className={styles.sessionList}>
              {sessions.map((s) => (
                <li key={s.id} className={styles.sessionRow}>
                  <span className={styles.sessionTime}>{formatTimeRange(s.createdAt, s.minutes)}</span>
                  <span className={styles.sessionTarget}>
                    {!s.object ? (
                      <span className={styles.sessionMuted}>Không gắn mục</span>
                    ) : s.object.type === 'NOTE' ? (
                      <Link className={styles.sessionLink} href={href(`/notes/${s.object.id}`)}>
                        {s.object.title}
                      </Link>
                    ) : s.object.type === 'DECK' ? (
                      <Link className={styles.sessionLink} href={href(`/review/decks/${s.object.id}`)}>
                        {s.object.title}
                      </Link>
                    ) : (
                      <button type="button" className={styles.sessionLink} onClick={() => openItem(s.object!.id)}>
                        {s.object.title}
                      </button>
                    )}
                  </span>
                  <span className={styles.sessionDuration}>{s.minutes} phút</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
