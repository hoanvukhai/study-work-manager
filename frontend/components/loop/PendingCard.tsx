'use client';

import React from 'react';
import Link from 'next/link';
import { useNotificationSettings } from '@/hooks/useNotifications';
import { usePendingReflections } from '@/hooks/useLoop';
import PendingReflectionList from './PendingReflectionList';
import styles from './Loop.module.css';

/** Thẻ "Chờ đúc kết" ở Tổng quan: ẩn khi không có gì chờ hoặc khi tài khoản tắt nhắc. */
export default function PendingCard({ onOpenObject }: { onOpenObject?: (id: string) => void }) {
  const { data: settings } = useNotificationSettings();
  const enabled = settings ? settings.enableReflect : true;
  const { data } = usePendingReflections(3, 0, enabled);
  if (!enabled || !data || data.total === 0) return null;

  return (
    <section className={styles.pendingCard} aria-label="Chờ đúc kết">
      <div className={styles.pendingHead}>
        <h3 className={styles.pendingTitle}>🎓 Chờ đúc kết ({data.total})</h3>
        <Link href="/reports#duc-ket" className={styles.linkBtn}>
          Xem tất cả →
        </Link>
      </div>
      <PendingReflectionList pageSize={3} compact onOpenObject={onOpenObject} />
    </section>
  );
}
