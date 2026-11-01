'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Sun, CheckCircle2, FileText, Sparkles, Plus } from 'lucide-react';
import { useCapture } from '@/components/capture/CaptureProvider';
import styles from './MobileNav.module.css';

const ITEMS = [
  { label: 'Hôm nay', href: '/', icon: <Sun size={20} /> },
  { label: 'Việc', href: '/tasks', icon: <CheckCircle2 size={20} /> },
  null,
  { label: 'Ghi chú', href: '/notes', icon: <FileText size={20} /> },
  { label: 'Đúc kết', href: '/reflect', icon: <Sparkles size={20} /> },
];

export default function MobileNav() {
  const pathname = usePathname();
  const capture = useCapture();
  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`));

  return (
    <nav className={styles.mobileNav} aria-label="Thanh điều hướng di động">
      {ITEMS.map((item) =>
        item === null ? (
          <button key="add" type="button" className={styles.addBtn} onClick={() => capture.open()} aria-label="Thêm mới">
            <Plus size={22} />
          </button>
        ) : (
          <Link key={item.href} href={item.href} className={`${styles.navItem} ${isActive(item.href) ? styles.navItemActive : ''}`}>
            {item.icon}
            <span>{item.label}</span>
          </Link>
        ),
      )}
    </nav>
  );
}
