'use client';

import React from 'react';
import { Dialog } from '@/components/ui';
import { useActivity } from '@/hooks/useCollab';
import { describeActivity } from '@/lib/collab-api';
import styles from './Collab.module.css';

/** Nhật ký hoạt động của một Không gian chung: ai làm gì, mới nhất trước. */
export default function ActivityDialog({ spaceId, spaceName, onClose }: { spaceId: string; spaceName: string; onClose: () => void }) {
  const { data = [], isLoading } = useActivity(spaceId);
  return (
    <Dialog open onClose={onClose} title={`Hoạt động · ${spaceName}`} maxWidth={520}>
      {isLoading ? (
        <p className={styles.hint}>Đang tải…</p>
      ) : data.length === 0 ? (
        <p className={styles.hint}>Chưa có hoạt động. Nhật ký chỉ ghi khi Không gian có thành viên.</p>
      ) : (
        <ul className={styles.feed}>
          {data.map((a) => (
            <li key={a.id} className={styles.feedItem}>
              {describeActivity(a)}
              <time dateTime={a.createdAt}>{new Date(a.createdAt).toLocaleString('vi-VN')}</time>
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  );
}
