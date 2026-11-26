'use client';

import React from 'react';
import { ListChecks } from 'lucide-react';
import { countSteps, type StepItem } from '@/lib/steps';
import styles from './StepsChip.module.css';

/**
 * Nhãn tiến độ «các bước» gọn gàng trên dòng Danh sách và thẻ Bảng: biểu tượng + x/y, xanh khi xong hết.
 */
export default function StepsChip({ steps }: { steps?: StepItem[] | null }) {
  const { done, total } = countSteps(steps);
  if (total === 0) return null;
  const full = done === total;
  return (
    <span className={`${styles.chip} ${full ? styles.full : ''}`} title="Các bước" aria-label={`${done} trên ${total} bước đã xong`}>
      <ListChecks size={12} aria-hidden="true" />
      {done}/{total}
    </span>
  );
}
