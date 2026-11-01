'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui';
import { usePendingReflections } from '@/hooks/useLoop';
import { useReflection } from './ReflectionProvider';
import styles from './Loop.module.css';

const ICON = { TASK: '✓', NOTE: '≡', EVENT: '◷', REFERENCE: '↗' } as const;

function whenText(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  const days = Math.floor((Date.now() - d.getTime()) / 86400000);
  if (days <= 0) return 'xong hôm nay';
  if (days === 1) return 'xong hôm qua';
  return `xong ${d.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' })}`;
}

interface Props {
  /** Số dòng mỗi trang. Gọn (Tổng quan) thì không phân trang. */
  pageSize?: number;
  compact?: boolean;
  onOpenObject?: (id: string) => void;
}

/** Hàng chờ đúc kết: những việc đáng rút kinh nghiệm mà bạn chưa kịp làm. */
export default function PendingReflectionList({ pageSize = 20, compact = false, onOpenObject }: Props) {
  const [page, setPage] = useState(0);
  const { data, isLoading } = usePendingReflections(pageSize, page * pageSize);
  const reflection = useReflection();

  if (isLoading) return <p className={styles.emptyHint}>Đang tải…</p>;
  if (!data || data.total === 0) {
    return <p className={styles.emptyHint}>Không có gì chờ đúc kết. Làm xong việc lớn, hệ thống sẽ hỏi bạn rút ra gì.</p>;
  }
  const pages = Math.ceil(data.total / pageSize);

  return (
    <>
      <ul className={styles.pendingList}>
        {data.items.map((it) => (
          <li key={it.object.id} className={styles.pendingItem}>
            <div className={styles.pendingMain}>
              <button type="button" className={styles.pendingName} onClick={() => onOpenObject?.(it.object.id)} title={it.object.title}>
                {ICON[it.object.type]} {it.object.title}
              </button>
              <p className={styles.pendingWhy}>
                {whenText(it.object.doneAt)}
                {!compact && it.reasons[0] ? ` · ${it.reasons[0].text}` : ''}
              </p>
            </div>
            <div className={styles.pendingActions}>
              <Button size="sm" onClick={() => void reflection.openFor(it.object.id, 'QUEUE')}>
                Đúc kết
              </Button>
              <Button size="sm" variant="ghost" onClick={() => void reflection.skip(it.object.id, 'QUEUE')}>
                Bỏ qua
              </Button>
            </div>
          </li>
        ))}
      </ul>
      {!compact && pages > 1 && (
        <div className={styles.pager}>
          <Button size="sm" variant="ghost" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
            ← Trước
          </Button>
          <span>
            Trang {page + 1}/{pages}
          </span>
          <Button size="sm" variant="ghost" disabled={page >= pages - 1} onClick={() => setPage((p) => p + 1)}>
            Sau →
          </Button>
        </div>
      )}
    </>
  );
}
