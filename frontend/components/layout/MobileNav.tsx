'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Sun, CheckCircle2, FileText, GraduationCap, Plus } from 'lucide-react';
import { useCapture } from '@/components/capture/CaptureProvider';
import { useScope } from '@/lib/scope-context';
import { useStudyStats } from '@/hooks/useStudy';
import { visibleNav } from '@/lib/tools';
import styles from './MobileNav.module.css';

/** Thanh tab dưới (điện thoại): Hôm nay, Việc, ＋, Ghi chú, Học tập — Học tập dẫn tới Ôn tập nếu đang bật, không thì Tập trung. */
export default function MobileNav() {
  const pathname = usePathname();
  const capture = useCapture();
  const { spaces, space, href } = useScope();
  const { data: stats } = useStudyStats();
  const studyItem = visibleNav(spaces, space, (stats?.totalCards ?? 0) > 0).find((n) => n.id === 'review') ?? { href: '/focus' };
  const study = ['/review', '/focus'];
  const ITEMS = [
    { label: space ? 'Tổng quan' : 'Hôm nay', path: '/', icon: <Sun size={20} />, active: pathname === '/' },
    { label: 'Việc', path: '/tasks', icon: <CheckCircle2 size={20} />, active: pathname.startsWith('/tasks') },
    null,
    { label: 'Ghi chú', path: '/notes', icon: <FileText size={20} />, active: pathname.startsWith('/notes') },
    { label: 'Học tập', path: studyItem.href, icon: <GraduationCap size={20} />, active: study.some((p) => pathname.startsWith(p)) },
  ];

  return (
    <nav className={styles.mobileNav} aria-label="Thanh điều hướng di động">
      {ITEMS.map((item) =>
        item === null ? (
          <button key="add" type="button" className={styles.addBtn} onClick={() => capture.open()} aria-label="Thêm mới">
            <Plus size={22} />
          </button>
        ) : (
          <Link key={item.path} href={href(item.path)} className={`${styles.navItem} ${item.active ? styles.navItemActive : ''}`}>
            {item.icon}
            <span>{item.label}</span>
          </Link>
        ),
      )}
    </nav>
  );
}
