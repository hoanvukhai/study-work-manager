'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronDown, LogOut, Monitor, Moon, Settings as SettingsIcon, Shield, Sun } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { useTheme, type ThemePreference } from '@/lib/theme-context';
import styles from './AccountMenu.module.css';

const THEMES: { value: ThemePreference; label: string; icon: React.ReactNode }[] = [
  { value: 'light', label: 'Sáng', icon: <Sun size={14} /> },
  { value: 'dark', label: 'Tối', icon: <Moon size={14} /> },
  { value: 'system', label: 'Theo máy', icon: <Monitor size={14} /> },
];

/**
 * Khối tài khoản ngay dưới logo (plan/12 7.10). Bấm tên mở bảng: Cài đặt, Quản trị (chỉ ADMIN),
 * Giao diện Sáng/Tối/Theo máy, Đăng xuất. compact: chỉ còn ảnh đại diện (thanh thu gọn: bảng mở sang phải;
 * thanh trên của Không gian: placement="down-end", bảng mở xuống, canh phải).
 */
export default function AccountMenu({ compact = false, placement }: { compact?: boolean; placement?: 'down' | 'side' | 'down-end' }) {
  const where = placement ?? (compact ? 'side' : 'down');
  const { user, logout } = useAuth();
  const { preference, setPreference } = useTheme();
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

  const name = user?.fullName || 'Người dùng';
  const initial = name.trim().split(/\s+/).pop()?.charAt(0).toUpperCase() || 'U';
  const close = () => setOpen(false);

  return (
    <div className={`${styles.account} ${compact ? styles.compact : ''}`} ref={ref}>
      <button
        type="button"
        className={`${styles.trigger} ${open ? styles.triggerOpen : ''}`}
        onClick={() => setOpen((o) => !o)}
        aria-label="Menu tài khoản"
        aria-expanded={open}
        title={compact ? name : undefined}
      >
        <span className={styles.avatar}>{initial}</span>
        {!compact && (
          <>
            <span className={styles.name}>{name}</span>
            <ChevronDown size={14} className={`${styles.chevron} ${open ? styles.chevronOpen : ''}`} />
          </>
        )}
      </button>
      {open && (
        <div className={`${styles.menu} ${where === 'side' ? styles.menuSide : where === 'down-end' ? styles.menuDownEnd : styles.menuDown}`} role="region" aria-label="Tài khoản">
          <div className={styles.who}>
            <strong>{name}</strong>
            <span>{user?.email}</span>
          </div>
          <Link href="/settings" className={styles.item} onClick={close}>
            <SettingsIcon size={16} /> Cài đặt
          </Link>
          {user?.role === 'ADMIN' && (
            <Link href="/admin" className={styles.item} onClick={close}>
              <Shield size={16} /> Quản trị
            </Link>
          )}
          <div className={styles.group}>
            <span className={styles.groupTitle} id="account-theme-label">Giao diện</span>
            <div className={styles.segmented} role="radiogroup" aria-labelledby="account-theme-label">
              {THEMES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  role="radio"
                  aria-checked={preference === t.value}
                  className={`${styles.segment} ${preference === t.value ? styles.segmentActive : ''}`}
                  onClick={() => setPreference(t.value)}
                >
                  {t.icon}
                  <span>{t.label}</span>
                </button>
              ))}
            </div>
          </div>
          <button type="button" className={`${styles.item} ${styles.danger}`} onClick={() => { close(); logout(); }}>
            <LogOut size={16} /> Đăng xuất
          </button>
        </div>
      )}
    </div>
  );
}
