'use client';

import React from 'react';
import { BarChart3, BookOpenCheck, CheckCircle2, Flame } from 'lucide-react';
import { useDeck, useStudyStats } from '@/hooks/useStudy';
import { useScope } from '@/lib/scope-context';
import ReviewSession from '@/components/study/ReviewSession';
import styles from '@/components/study/Study.module.css';

const WEEKDAY = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

function weekdayOf(dateKey: string, isLast: boolean): string {
  if (isLast) return 'Nay';
  return WEEKDAY[new Date(`${dateKey}T12:00:00.000Z`).getUTCDay()];
}

export default function StudyScreen({ embedded = false, deckId, onPickDecks }: { embedded?: boolean; deckId?: string; onPickDecks?: () => void }) {
  const { spaceId } = useScope();
  const { data: deck } = useDeck(deckId);
  const { data: stats } = useStudyStats({ spaceId });
  const days = stats?.last7Days ?? [];
  const maxActivity = Math.max(1, ...days.map((d) => d.reviews));

  return (
    <div className={styles.page}>
      {!embedded && (
        <div>
          <h1 className={styles.pageTitle}>Học tập</h1>
          <p className={styles.pageSub}>Ôn đúng lúc sắp quên và ghi lại thời gian học thật.</p>
        </div>
      )}

      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statHead}>
            <BookOpenCheck size={14} aria-hidden="true" />
            <span>Cần ôn hôm nay</span>
          </div>
          <div className={styles.statValue}>{stats?.dueNow ?? '–'}</div>
          <div className={styles.statLabel}>Thẻ cần ôn hôm nay</div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statHead}>
            <CheckCircle2 size={14} aria-hidden="true" />
            <span>Hoàn thành</span>
          </div>
          <div className={styles.statValue}>{stats?.reviewedToday ?? '–'}</div>
          <div className={styles.statLabel}>Đã ôn hôm nay</div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statHead}>
            <Flame size={14} color="#f59e0b" aria-hidden="true" />
            <span>Nhịp duy trì</span>
          </div>
          <div className={styles.statValue}>
            {stats ? stats.streakDays : '–'} <Flame size={18} color="#f59e0b" style={{ verticalAlign: '-2px' }} aria-hidden="true" />
          </div>
          <div className={styles.statLabel}>Chuỗi ngày học liên tiếp</div>
        </div>
      </div>

      <div className={styles.mainGrid}>
        <ReviewSession spaceId={spaceId} deckId={deckId} deckTitle={deck?.title} onPickDecks={onPickDecks} />

        <div className={styles.sideStack}>
          <section className={styles.panel} aria-label="Hoạt động 7 ngày">
            <div className={styles.sidePanelHead}>
              <div className={styles.panelTitle}>
                <BarChart3 size={16} color="var(--primary-blue)" aria-hidden="true" />
                7 ngày gần nhất
              </div>
              <span className={styles.sideBadge}>Lượt ôn / ngày</span>
            </div>

            <div className={styles.bars}>
              {(days.length > 0 ? days : Array.from({ length: 7 }, (_, i) => ({ date: `${i}`, reviews: 0, minutes: 0 }))).map((d, idx, arr) => {
                const isToday = idx === arr.length - 1;
                const value = d.reviews;
                const pct = value > 0 ? Math.max(14, Math.round((value / maxActivity) * 100)) : 0;
                return (
                  <div
                    key={d.date}
                    className={`${styles.barCol} ${isToday ? styles.barColToday : ''}`}
                    title={days.length > 0 ? `${d.date}: ${d.reviews} lượt ôn` : undefined}
                  >
                    <div className={styles.barStage}>
                      {pct > 0 ? <div className={styles.bar} style={{ height: `${pct}%` }} /> : <span className={styles.barEmptyTick} />}
                    </div>
                    <span className={styles.barDayLabel}>{days.length > 0 ? weekdayOf(d.date, isToday) : '–'}</span>
                  </div>
                );
              })}
            </div>
            <div className={styles.hint}>Cột = số lượt ôn trong ngày</div>
          </section>
        </div>
      </div>
    </div>
  );
}
