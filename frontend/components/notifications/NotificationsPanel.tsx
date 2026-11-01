'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { X } from 'lucide-react';
import { useDeleteNotification, useMarkAllRead, useMarkRead, useNotifications, useUnreadCount } from '@/hooks/useNotifications';
import type { AppNotification } from '@/lib/notifications-api';
import { destinationOf } from './NotificationBell';
import NotificationItem from './NotificationItem';
import { useReflection } from '@/components/loop/ReflectionProvider';
import styles from '../layout/Rail.module.css';

/** Danh sách thông báo trong khung bên phải (máy tính). `onObject` mở chi tiết việc. */
export default function NotificationsPanel({ onClose, onObject }: { onClose: () => void; onObject: (id: string) => void }) {
  const router = useRouter();
  const { data } = useNotifications(false, 30, true);
  const { data: unread } = useUnreadCount();
  const markRead = useMarkRead();
  const markAll = useMarkAllRead();
  const del = useDeleteNotification();
  const reflection = useReflection();
  const count = unread?.unreadCount ?? 0;

  const open = (n: AppNotification) => {
    if (!n.isRead) markRead.mutate(n.id);
    const dest = destinationOf(n);
    if (dest.reflectId) void reflection.openFor(dest.reflectId, 'REMINDER');
    else if (dest.objectId) onObject(dest.objectId);
    else if (dest.href) router.push(dest.href);
  };

  return (
    <div className={styles.panelBody}>
      <div className={styles.panelHead}>
        <h2>Thông báo</h2>
        {count > 0 && (
          <button type="button" className={styles.textBtn} onClick={() => markAll.mutate()}>
            Đánh dấu tất cả đã đọc
          </button>
        )}
        <button type="button" className={styles.btnSm} onClick={onClose} aria-label="Đóng">
          <X size={16} />
        </button>
      </div>
      <div className={styles.panelScroll}>
        {data && data.items.length === 0 && <p className={styles.emptyNote}>Chưa có thông báo nào.</p>}
        {data?.items.map((n) => (
          <NotificationItem key={n.id} notification={n} onOpen={open} onDelete={(x) => del.mutate(x.id)} />
        ))}
      </div>
      <div className={styles.panelFoot}>
        <Link href="/notifications" className={styles.textBtn} onClick={onClose}>
          Xem tất cả
        </Link>
      </div>
    </div>
  );
}
