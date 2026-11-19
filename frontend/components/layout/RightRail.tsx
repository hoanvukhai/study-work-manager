'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Moon, Search, Settings as SettingsIcon, Shield, Sun, Timer } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { useLayout } from '@/lib/layout-context';
import { useScope } from '@/lib/scope-context';
import { useTheme } from '@/lib/theme-context';
import { useCapture } from '@/components/capture/CaptureProvider';
import { formatClock, useFocus } from '@/components/study/FocusProvider';
import NotificationBell from '@/components/notifications/NotificationBell';
import ObjectDetailDrawer from '../objects/ObjectDetailDrawer';
import AccountMenu from './AccountMenu';
import CommandPalette from './CommandPalette';
import { useCommandPalette } from './useCommandPalette';
import styles from './RightRail.module.css';

/** Thanh phải (máy tính): các thứ của riêng người dùng — tìm kiếm, thông báo, cài đặt, tài khoản, sáng/tối. */
export default function RightRail() {
  const pathname = usePathname();
  const { user } = useAuth();
  const { isDesktop } = useLayout();
  const { theme, toggleTheme } = useTheme();
  const { href } = useScope();
  const capture = useCapture();
  const focus = useFocus();
  const palette = useCommandPalette(isDesktop);
  const [openId, setOpenId] = useState<string | null>(null);

  if (!isDesktop) return null;
  const on = (p: string) => pathname === p || pathname.startsWith(`${p}/`);

  return (
    <>
      <div className={styles.rail} role="toolbar" aria-orientation="vertical" aria-label="Công cụ cá nhân">
        <button type="button" className={styles.btn} onClick={() => palette.setOpen(true)} aria-label="Tìm kiếm" title="Tìm kiếm (Ctrl + K)">
          <Search size={18} />
        </button>
        <NotificationBell align="right" />
        {focus.active && (
          <Link
            href={focus.startedInSpace ? href('/focus', { spaceId: focus.startedInSpace }) : '/spaces'}
            className={`${styles.btn} ${styles.focusBtn} ${on('/focus') ? styles.active : ''}`}
            aria-label={`Đồng hồ tập trung ${formatClock(focus.secondsLeft)}`}
            title="Đồng hồ tập trung đang chạy"
          >
            <Timer size={16} />
            <span className={styles.focusTime}>{formatClock(focus.secondsLeft)}</span>
          </Link>
        )}
        <Link href="/settings" className={`${styles.btn} ${on('/settings') ? styles.active : ''}`} aria-label="Cài đặt" title="Cài đặt">
          <SettingsIcon size={18} />
        </Link>
        {user?.role === 'ADMIN' && (
          <Link href="/admin" className={`${styles.btn} ${on('/admin') ? styles.active : ''}`} aria-label="Quản trị" title="Quản trị">
            <Shield size={18} />
          </Link>
        )}
        <span className={styles.spacer} />
        <button type="button" className={styles.btn} onClick={toggleTheme} aria-label="Đổi giao diện sáng tối" title={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}>
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <AccountMenu showName={false} side="right" />
      </div>

      <CommandPalette isOpen={palette.open} onClose={() => palette.setOpen(false)} onSelectObject={setOpenId} onCreateObject={() => capture.open()} />
      {openId && <ObjectDetailDrawer objectId={openId} onClose={() => setOpenId(null)} onSelectObject={setOpenId} />}
    </>
  );
}
