'use client';

import React from 'react';
import { ListChecks } from 'lucide-react';
import { countSteps, type StepItem } from '@/lib/steps';
import styles from './StepsChip.module.css';

/**
 * Nhãn «các bước» trên dòng Danh sách và thẻ Bảng: biểu tượng + x/y, xanh khi xong hết.
 * Có `onClick` (Danh sách) thì là nút bấm mở khung nổi các bước (QD-80).
 */
export default function StepsChip({ steps, expanded, onClick }: { steps?: StepItem[] | null; expanded?: boolean; onClick?: () => void }) {
  const { done, total } = countSteps(steps);
  if (total === 0) return null;
  const full = done === total;
  if (onClick) {
    return (
      <button
        type="button"
        className={`${styles.chip} ${styles.btn} ${full ? styles.full : ''}`}
        title={expanded ? 'Đóng các bước' : 'Xem và tick các bước'}
        aria-haspopup="dialog"
        aria-label={`${done} trên ${total} bước đã xong`}
        aria-expanded={!!expanded}
        onClick={onClick}
      >
        <ListChecks size={12} aria-hidden="true" />
        {done}/{total}
      </button>
    );
  }
  return (
    <span className={`${styles.chip} ${full ? styles.full : ''}`} title="Các bước" aria-label={`${done} trên ${total} bước đã xong`}>
      <ListChecks size={12} aria-hidden="true" />
      {done}/{total}
    </span>
  );
}
