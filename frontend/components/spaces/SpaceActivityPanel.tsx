'use client';

import React from 'react';
import { useActivity } from '@/hooks/useCollab';
import { describeActivity } from '@/lib/collab-api';
import styles from './Collab.module.css';

/** Tab «Hoạt động»: nhật ký ai làm gì trong Không gian chung, mới nhất trước. */
export default function SpaceActivityPanel({ spaceId }: { spaceId: string }) {
  const { data = [], isLoading } = useActivity(spaceId);
  return isLoading ? (
    <p className={styles.hint}>Đang tải…</p>
  ) : data.length === 0 ? (
    <p className={styles.hint}>Chưa có hoạt động. Nhật ký chỉ ghi khi Không gian có thành viên.</p>
  ) : (
    <ul className={styles.feed} style={{ maxWidth: 640 }}>
      {data.map((a) => (
        <li key={a.id} className={styles.feedItem}>
          {describeActivity(a)}
          <time dateTime={a.createdAt}>{new Date(a.createdAt).toLocaleString('vi-VN')}</time>
        </li>
      ))}
    </ul>
  );
}
