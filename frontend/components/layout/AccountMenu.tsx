'use client';

import React, { useEffect, useRef, useState } from 'react';
import { LogOut } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import styles from './AccountMenu.module.css';

/** Tài khoản ở chân Sidebar: bấm mở lên trên, có tên, email và Đăng xuất. Cài đặt và Quản trị có link riêng trên Sidebar. */
export default function AccountMenu({ showName = true, side = 'left' }: { showName?: boolean; side?: 'left' | 'right' }) {
  const { user, logout } = useAuth();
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

  return (
    <div className={styles.account} ref={ref} style={{ flex: showName ? 1 : undefined, minWidth: 0 }}>
      <button type="button" className={styles.trigger} onClick={() => setOpen((o) => !o)} aria-label="Menu tài khoản" aria-expanded={open} title={user?.fullName}>
        <span className={styles.avatar}>{initial}</span>
        {showName && <span className={styles.name}>{user?.fullName || 'Người dùng'}</span>}
      </button>
      {open && (
        <div className={`${styles.menu} ${styles.menuUp} ${side === 'right' ? styles.menuRight : ''}`} role="region" aria-label="Tài khoản">
          <div className={styles.who}>
            <strong>{user?.fullName || 'Người dùng'}</strong>
            <span>{user?.email}</span>
          </div>
          <button type="button" className={`${styles.item} ${styles.danger}`} onClick={() => { setOpen(false); logout(); }}>
            <LogOut size={16} /> Đăng xuất
          </button>
        </div>
      )}
    </div>
  );
}
