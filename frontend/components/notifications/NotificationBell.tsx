'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bell } from 'lucide-react';
import {
  useDeleteNotification,
  useMarkAllRead,
  useMarkRead,
  useNotifications,
  useUnreadCount,
} from '@/hooks/useNotifications';
import { useScope } from '@/lib/scope-context';
import type { AppNotification } from '@/lib/notifications-api';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import NotificationItem from './NotificationItem';
import headerStyles from '../layout/Header.module.css';
import styles from './Notifications.module.css';

/** Mở nơi liên quan tới thông báo: mục cụ thể → khung chi tiết; ôn tập → /review; còn lại → Tổng quan. */
export function destinationOf(n: AppNotification): { objectId?: string; href?: string } {
  if (n.data?.action === 'open' && n.data.href) return { href: n.data.href };
  if (n.objectId) return { objectId: n.objectId };
  // Thẻ đến hạn có thể ở nhiều Không gian: Trang chủ có khối «Học tập» liệt kê từng Không gian
  if (n.type === 'STUDY_DUE') return { href: '/' };
  if (n.type === 'DAILY_DIGEST') return { href: '/' };
  if (n.type === 'WEEKLY_SUMMARY') return { href: '/reports' };
  return {};
}

/** `align`: bên nào của nút thì khung thông báo bám vào (Sidebar dùng `left` để không tràn ra ngoài màn hình). */
export default function NotificationBell({ align = 'right' }: { align?: 'left' | 'right' }) {
  const router = useRouter();
  const { level, spaceId, space } = useScope();
  const [open, setOpen] = useState(false);
  const [scopeTab, setScopeTab] = useState<'all' | 'space'>('all');
  const [drawerId, setDrawerId] = useState<string | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const inSpace = level === 'inside' && !!spaceId && !!space;
  const { data: unread } = useUnreadCount();
  const { data } = useNotifications(false, 20, open);
  const markRead = useMarkRead();
  const markAll = useMarkAllRead();
  const del = useDeleteNotification();

  useEffect(() => {
    if (!inSpace && scopeTab === 'space') setScopeTab('all');
  }, [inSpace, scopeTab]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const count = unread?.unreadCount ?? 0;
  const visibleItems = useMemo(() => {
    const list = data?.items ?? [];
    if (inSpace && scopeTab === 'space') return list.filter((n) => n.space?.id === spaceId);
    return list;
  }, [data?.items, inSpace, scopeTab, spaceId]);

  const handleOpen = (n: AppNotification) => {
    if (!n.isRead) markRead.mutate(n.id);
    setOpen(false);
    const dest = destinationOf(n);
    if (dest.objectId) setDrawerId(dest.objectId);
    else if (dest.href) router.push(dest.href);
  };

  return (
    <div className={styles.bellWrap} ref={wrapRef}>
      <button
        type="button"
        className={`${headerStyles.iconBtn} ${styles.bellBtn}`}
        onClick={() => setOpen((o) => !o)}
        aria-label={count > 0 ? `Thông báo, ${count} chưa đọc` : 'Thông báo'}
        aria-expanded={open}
        title={count > 0 ? `Thông báo (${count} chưa đọc)` : 'Thông báo'}
      >
        <Bell size={18} />
        {count > 0 && <span className={styles.badge}>{count > 99 ? '99+' : count}</span>}
      </button>

      {open && (
        <div className={`${styles.dropdown} ${align === 'left' ? styles.dropdownLeft : ''}`} role="dialog" aria-label="Danh sách thông báo">
          <div className={styles.dropHeader}>
            <span>Thông báo</span>
            {count > 0 && (
              <button type="button" className={styles.linkBtn} onClick={() => markAll.mutate()}>
                Đánh dấu tất cả đã đọc
              </button>
            )}
          </div>
          {inSpace && (
            <div className={styles.dropTabs} role="tablist" aria-label="Phạm vi thông báo">
              <button
                type="button"
                role="tab"
                aria-selected={scopeTab === 'all'}
                className={`${styles.dropTab} ${scopeTab === 'all' ? styles.dropTabActive : ''}`}
                onClick={() => setScopeTab('all')}
              >
                Tất cả
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={scopeTab === 'space'}
                className={`${styles.dropTab} ${scopeTab === 'space' ? styles.dropTabActive : ''}`}
                onClick={() => setScopeTab('space')}
              >
                Không gian này
              </button>
            </div>
          )}
          <div className={styles.dropList}>
            {data && visibleItems.length === 0 && (
              <div className={styles.empty}>
                {inSpace && scopeTab === 'space' ? `Chưa có thông báo nào trong «${space.name}».` : 'Chưa có thông báo nào.'}
              </div>
            )}
            {visibleItems.map((n) => (
              <NotificationItem key={n.id} notification={n} onOpen={handleOpen} onDelete={(x) => del.mutate(x.id)} />
            ))}
          </div>
          <div className={styles.dropFooter}>
            <Link href="/notifications" className={styles.linkBtn} onClick={() => setOpen(false)}>
              Xem tất cả →
            </Link>
          </div>
        </div>
      )}

      {drawerId && (
        <ObjectDetailDrawer objectId={drawerId} onClose={() => setDrawerId(null)} onSelectObject={(id) => setDrawerId(id)} />
      )}
    </div>
  );
}
