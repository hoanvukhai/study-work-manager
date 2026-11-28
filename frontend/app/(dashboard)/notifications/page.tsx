'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bell, CheckCheck, Settings } from 'lucide-react';
import { useDeleteNotification, useMarkAllRead, useMarkRead, useNotifications } from '@/hooks/useNotifications';
import NotificationItem from '@/components/notifications/NotificationItem';
import { destinationOf } from '@/components/notifications/NotificationBell';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import type { AppNotification } from '@/lib/notifications-api';
import styles from '@/components/notifications/Notifications.module.css';

export default function NotificationsPage() {
  const router = useRouter();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [drawerId, setDrawerId] = useState<string | null>(null);

  const { data, isLoading, isError } = useNotifications(unreadOnly, 100);
  const markRead = useMarkRead();
  const markAll = useMarkAllRead();
  const del = useDeleteNotification();

  const items = data?.items ?? [];

  const open = (n: AppNotification) => {
    if (!n.isRead) markRead.mutate(n.id);
    const dest = destinationOf(n);
    if (dest.objectId) setDrawerId(dest.objectId);
    else if (dest.href) router.push(dest.href);
  };

  return (
    <div className={styles.pageShell}>
      <header className={styles.headerBand}>
        <div className={styles.headerInner}>
          <div className={styles.titleBlock}>
            <h1 className={styles.pageTitle}>
              <span className={styles.titleBadge} aria-hidden>
                <Bell size={20} />
              </span>
              Thông báo
            </h1>
            <p className={styles.pageSub}>Nhắc hạn công việc, thẻ cần ôn và các cập nhật quan trọng dành cho bạn.</p>
          </div>

          <div className={styles.pageBar}>
            <div className={styles.filterSeg}>
              <button
                type="button"
                className={`${styles.segBtn} ${!unreadOnly ? styles.segBtnActive : ''}`}
                onClick={() => setUnreadOnly(false)}
              >
                Tất cả
              </button>
              <button
                type="button"
                className={`${styles.segBtn} ${unreadOnly ? styles.segBtnActive : ''}`}
                onClick={() => setUnreadOnly(true)}
              >
                Chưa đọc{data ? ` (${data.unreadCount})` : ''}
              </button>
            </div>
            <Button variant="outline" size="sm" disabled={!data || data.unreadCount === 0} onClick={() => markAll.mutate()}>
              <CheckCheck size={15} /> Đánh dấu tất cả đã đọc
            </Button>
          </div>
        </div>
      </header>

      <div className={styles.stageViewport}>
        <div className={styles.page}>
          <div className={styles.pageList}>
            {isLoading && <Skeleton height={160} />}
            {isError && <div className={styles.empty}>Không tải được thông báo.</div>}
            {data && items.length === 0 && (
              <div className={styles.empty}>{unreadOnly ? 'Không còn thông báo chưa đọc.' : 'Chưa có thông báo nào.'}</div>
            )}
            {items.map((n) => (
              <NotificationItem key={n.id} notification={n} onOpen={open} onDelete={(x) => del.mutate(x.id)} />
            ))}
          </div>

          <div className={styles.settingsFooterCard}>
            <Settings size={15} className={styles.settingsFooterIcon} />
            <span>
              Chọn khi nào nhận thông báo và giờ yên lặng ở{' '}
              <Link href="/settings?tab=notifications" className={styles.settingsFooterLink}>
                Cài đặt → Thông báo
              </Link>
              .
            </span>
          </div>
        </div>
      </div>

      {drawerId && <ObjectDetailDrawer objectId={drawerId} onClose={() => setDrawerId(null)} onSelectObject={(id) => setDrawerId(id)} />}
    </div>
  );
}
