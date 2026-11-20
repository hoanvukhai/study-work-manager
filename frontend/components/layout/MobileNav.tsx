'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { BarChart3, Calendar as CalendarIcon, CheckCircle2, FileText, Home, LayoutDashboard, LayoutGrid, Menu, Plus } from 'lucide-react';
import { useCapture } from '@/components/capture/CaptureProvider';
import { useLayout } from '@/lib/layout-context';
import { useScope } from '@/lib/scope-context';
import CreateSpaceModal from '@/components/spaces/CreateSpaceModal';
import styles from './MobileNav.module.css';

/** Thanh tab dưới (điện thoại). Ngoài: Trang chủ · Không gian · ＋ (Không gian mới) · Lịch · Báo cáo. Trong: Tổng quan · Việc · ＋ · Ghi chú · ☰. */
export default function MobileNav() {
  const pathname = usePathname();
  const capture = useCapture();
  const { level, space, href } = useScope();
  const { toggleSidebar } = useLayout();
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const inside = level === 'inside' && !!space;
  const starts = (p: string) => pathname === p || pathname.startsWith(`${p}/`);

  const ITEMS: ({ label: string; path: string; icon: React.ReactNode; active: boolean } | { menu: true } | null)[] = inside
    ? [
        { label: 'Tổng quan', path: '/', icon: <LayoutDashboard size={20} />, active: pathname === '/' },
        { label: 'Việc', path: '/tasks', icon: <CheckCircle2 size={20} />, active: starts('/tasks') },
        null,
        { label: 'Ghi chú', path: '/notes', icon: <FileText size={20} />, active: starts('/notes') },
        { menu: true },
      ]
    : [
        { label: 'Trang chủ', path: '/', icon: <Home size={20} />, active: pathname === '/' },
        { label: 'Không gian', path: '/spaces', icon: <LayoutGrid size={20} />, active: starts('/spaces') },
        null,
        { label: 'Lịch', path: '/calendar', icon: <CalendarIcon size={20} />, active: starts('/calendar') },
        { label: 'Báo cáo', path: '/reports', icon: <BarChart3 size={20} />, active: starts('/reports') },
      ];

  return (
    <>
    <nav className={styles.mobileNav} aria-label="Thanh điều hướng di động">
      {ITEMS.map((item, i) =>
        item === null ? (
          <button key="add" type="button" className={styles.addBtn} onClick={() => (inside ? capture.open() : setCreating(true))} aria-label={inside ? 'Thêm mới' : 'Tạo Không gian mới'}>
            <Plus size={22} />
          </button>
        ) : 'menu' in item ? (
          <button key="menu" type="button" className={styles.navItem} onClick={toggleSidebar} aria-label="Mở menu">
            <Menu size={20} />
            <span>Menu</span>
          </button>
        ) : (
          <Link key={`${item.path}-${i}`} href={href(item.path)} className={`${styles.navItem} ${item.active ? styles.navItemActive : ''}`}>
            {item.icon}
            <span>{item.label}</span>
          </Link>
        ),
      )}
    </nav>
    {creating && (
      <CreateSpaceModal
        onClose={() => setCreating(false)}
        onCreated={(created) => {
          setCreating(false);
          router.push(`/?space=${created.id}`);
        }}
      />
    )}
    </>
  );
}
