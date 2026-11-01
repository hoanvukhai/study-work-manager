'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut, Moon, Search, Settings, Shield, Sun } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { useTheme } from '@/lib/theme-context';
import NotificationBell from '@/components/notifications/NotificationBell';
import { useCapture } from '@/components/capture/CaptureProvider';
import ObjectDetailDrawer from '../objects/ObjectDetailDrawer';
import CommandPalette from './CommandPalette';
import styles from './Rail.module.css';

/** Phím tắt Ctrl+K và hộp tìm kiếm — dùng chung cho thanh phải (máy tính) và thanh mỏng (điện thoại). */
export function useCommandPalette() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return { open, setOpen };
}

/** Menu tài khoản: tên, email, Cài đặt, Quản trị (nếu có), Đăng xuất. `side` quyết định hướng mở. */
export function AccountMenu({ side }: { side: 'left' | 'below' }) {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  const initial = (user?.fullName ?? 'U').trim().split(/\s+/).pop()?.charAt(0).toUpperCase() || 'U';
  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };
  return (
    <div className={styles.account} ref={ref}>
      <button type="button" className={styles.avatar} onClick={() => setOpen((o) => !o)} aria-label="Menu tài khoản" aria-expanded={open} title={user?.fullName}>
        {initial}
      </button>
      {open && (
        <div className={`${styles.menu} ${side === 'left' ? styles.menuLeft : styles.menuBelow}`} role="region" aria-label="Tài khoản">
          <div className={styles.who}>
            <strong>{user?.fullName || 'Người dùng'}</strong>
            <span>{user?.email}</span>
          </div>
          <button type="button" className={styles.item} onClick={() => go('/settings')}>
            <Settings size={16} /> Cài đặt
          </button>
          {user?.role === 'ADMIN' && (
            <button type="button" className={styles.item} onClick={() => go('/admin')}>
              <Shield size={16} /> Khu vực quản trị
            </button>
          )}
          <button type="button" className={`${styles.item} ${styles.danger}`} onClick={() => { setOpen(false); logout(); }}>
            <LogOut size={16} /> Đăng xuất
          </button>
        </div>
      )}
    </div>
  );
}

/** Thanh dọc bên phải (máy tính): tài khoản · tìm kiếm · thông báo · sáng/tối. Không có thanh trên cùng. */
export default function Rail() {
  const { theme, toggleTheme } = useTheme();
  const capture = useCapture();
  const palette = useCommandPalette();
  const [openId, setOpenId] = useState<string | null>(null);
  return (
    <aside className={styles.rail} aria-label="Tài khoản và công cụ">
      <AccountMenu side="left" />
      <span className={styles.sep} aria-hidden />
      <button type="button" className={styles.btn} onClick={() => palette.setOpen(true)} aria-label="Tìm kiếm" title="Tìm kiếm (Ctrl + K)">
        <Search size={18} />
      </button>
      <NotificationBell />
      <div className={styles.bottom}>
        <button type="button" className={styles.btn} onClick={toggleTheme} aria-label="Đổi giao diện sáng tối" title={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}>
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>
      <CommandPalette isOpen={palette.open} onClose={() => palette.setOpen(false)} onSelectObject={setOpenId} onCreateObject={() => capture.open()} />
      {openId && <ObjectDetailDrawer objectId={openId} onClose={() => setOpenId(null)} onSelectObject={setOpenId} />}
    </aside>
  );
}
