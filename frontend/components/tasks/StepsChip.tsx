'use client';

import React from 'react';
import { ChevronDown, ChevronUp, ListChecks } from 'lucide-react';
import { countSteps, type StepItem } from '@/lib/steps';
import styles from './StepsChip.module.css';

/**
 * Nhãn «các bước» trên dòng Danh sách và thẻ Bảng: biểu tượng + x/y, xanh khi xong hết.
 * Có `onClick` (Danh sách, QD-81) thì là nút thả các bước xuống ngay dưới dòng việc, bấm lại để gập.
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
        title={expanded ? 'Gập các bước' : 'Thả các bước xuống để tick'}
        aria-label={`${done} trên ${total} bước đã xong`}
        aria-expanded={!!expanded}
        onClick={onClick}
      >
        <ListChecks size={12} aria-hidden="true" />
        {done}/{total}
        {expanded ? <ChevronUp size={12} aria-hidden="true" /> : <ChevronDown size={12} aria-hidden="true" />}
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
