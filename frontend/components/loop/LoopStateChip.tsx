import React from 'react';
import type { ReflectionState } from '@/lib/loop-api';
import styles from './Loop.module.css';

/** Chip trạng thái đúc kết. Màu luôn đi kèm chữ (không chỉ dựa vào màu). */
export default function LoopStateChip({ state, lessons = 0 }: { state: ReflectionState; lessons?: number }) {
  if (state === 'PENDING') return <span className={`${styles.chip} ${styles.chipPending}`}>Chờ đúc kết</span>;
  if (state === 'REFLECTED') {
    return <span className={`${styles.chip} ${styles.chipReflected}`}>Đã đúc kết{lessons > 0 ? ` · ${lessons} bài học` : ''}</span>;
  }
  if (state === 'SKIPPED') return <span className={`${styles.chip} ${styles.chipSkipped}`}>Đã bỏ qua</span>;
  return null;
}

/** Huy hiệu của một mục trong trang Không gian (lấy từ GET /loop/badges). */
export function LoopBadgeChips({ badge }: { badge?: { pending?: true; lessons?: number; applied?: { done: number; total: number } } }) {
  if (!badge) return null;
  return (
    <>
      {badge.pending && <span className={`${styles.chip} ${styles.chipPending}`}>Chờ đúc kết</span>}
      {badge.lessons ? <span className={`${styles.chip} ${styles.chipLessons}`}>📚 {badge.lessons} bài học</span> : null}
      {badge.applied ? (
        <span className={`${styles.chip} ${styles.chipApplied}`}>
          → {badge.applied.done}/{badge.applied.total} đã áp dụng
        </span>
      ) : null}
    </>
  );
}
