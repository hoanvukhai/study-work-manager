import React from 'react';
import type { WeeklyReport } from '@/lib/reports-api';
import styles from './Loop.module.css';

const R = 36;
const C = 2 * Math.PI * R;

function Delta({ value, unit }: { value: number; unit: string }) {
  if (value === 0) return <span>không đổi so với tuần trước</span>;
  return (
    <span className={value > 0 ? styles.up : styles.down}>
      {value > 0 ? '↗ +' : '↘ '}
      {value} {unit} so với tuần trước
    </span>
  );
}

/** Thẻ "Vòng Tri–Hành tuần này": chỉ đo theo hướng tích cực (QD-24). */
export default function LoopReportCard({ report }: { report: WeeklyReport }) {
  const l = report.loop;
  if (!l) return null;
  const rate = l.reflectionRate;
  return (
    <section className={styles.reportCard} aria-label="Vòng Tri–Hành tuần này">
      <h3 className={styles.pendingTitle}>Vòng Tri–Hành tuần này</h3>
      <div className={styles.reportTop}>
        <div className={styles.ring}>
          <svg viewBox="0 0 84 84" width="84" height="84" aria-hidden="true">
            <circle cx="42" cy="42" r={R} fill="none" stroke="var(--surface-active)" strokeWidth="8" />
            {rate !== null && (
              <circle
                cx="42"
                cy="42"
                r={R}
                fill="none"
                stroke="var(--loop-learn)"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={`${(rate / 100) * C} ${C}`}
                transform="rotate(-90 42 42)"
              />
            )}
          </svg>
          <div className={styles.ringValue}>
            {rate === null ? '—' : `${rate}%`}
            <small>đúc kết</small>
          </div>
        </div>
        <div className={styles.reportLines}>
          {l.doneEligible > 0 ? (
            <span>
              Đúc kết <strong>{l.reflected}/{l.doneEligible}</strong> việc đáng rút kinh nghiệm
              {l.skipped + l.pending > 0 ? ` (${l.skipped} bỏ qua · ${l.pending} đang chờ)` : ''}
            </span>
          ) : (
            <span>Chưa có việc nào cần đúc kết tuần này</span>
          )}
          <span>
            📚 <strong>{l.lessonsWritten}</strong> bài học → <strong>{l.notesEnriched}</strong> ghi chú · <Delta value={report.vsPreviousWeek.lessonsWritten ?? 0} unit="bài học" />
          </span>
          <span>
            → <strong>{l.spawnedCreated}</strong> việc tạo từ ghi chú · <strong>{l.spawnedDone}</strong> đã xong
          </span>
          {l.topNotes.length > 0 && (
            <span>
              Ghi chú lớn lên nhiều nhất: {l.topNotes.map((n) => `${n.title} (${n.lessons})`).join(', ')}
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
