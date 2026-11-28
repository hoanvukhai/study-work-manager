'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { BarChart3, Calendar as CalendarIcon, Home, LayoutGrid, Menu, Plus } from 'lucide-react';
import { useCapture } from '@/components/capture/CaptureProvider';
import { useLayout } from '@/lib/layout-context';
import { useScope } from '@/lib/scope-context';
import { MOBILE_TOOL_IDS, spaceTools } from '@/lib/features';
import { SPACE_TOOL_ICONS } from './spaceToolIcons';
import CreateSpaceModal from '@/components/spaces/CreateSpaceModal';
import styles from './MobileNav.module.css';
import { spaceUrl } from '@/lib/space-url';

/** Thanh tab dưới (điện thoại). Ngoài: Trang chủ · Không gian · ＋ (Không gian mới) · Lịch · Báo cáo tuần (cùng tên với máy tính, plan/11 U8). Trong: Tổng quan · Công việc · ＋ · Ghi chú · ☰. */
export default function MobileNav() {
  const pathname = usePathname();
  const capture = useCapture();
  const { level, space, href } = useScope();
  const { toggleSidebar } = useLayout();
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const inside = level === 'inside' && !!space;
  const starts = (p: string) => pathname === p || pathname.startsWith(`${p}/`);

  type Item = { label: string; path: string; icon: React.ReactNode; active: boolean };
  // Ở trong: ba công cụ lấy từ danh mục chung của Không gian (plan/12 8.6)
  const tools: Item[] = spaceTools(space)
    .filter((t) => MOBILE_TOOL_IDS.includes(t.id))
    .map((t) => {
      const Icon = SPACE_TOOL_ICONS[t.id];
      return { label: t.label, path: t.href, icon: Icon ? <Icon size={20} /> : null, active: t.href === '/' ? pathname === '/' : starts(t.href) };
    });
  const ITEMS: (Item | { menu: true } | null)[] = inside
    ? [tools[0], tools[1], null, tools[2], { menu: true as const }].filter((x) => x !== undefined)
    : [
        { label: 'Trang chủ', path: '/', icon: <Home size={20} />, active: pathname === '/' },
        { label: 'Không gian', path: '/spaces', icon: <LayoutGrid size={20} />, active: starts('/spaces') },
        null,
        { label: 'Lịch', path: '/calendar', icon: <CalendarIcon size={20} />, active: starts('/calendar') },
        { label: 'Báo cáo tuần', path: '/reports', icon: <BarChart3 size={20} />, active: starts('/reports') },
      ];

  return (
    <>
    <nav className={styles.mobileNav} aria-label="Thanh điều hướng di động">
      {ITEMS.map((item, i) =>
        item === null ? (
          <button key="add" type="button" className={styles.addBtn} onClick={() => (inside ? capture.quick() : setCreating(true))} aria-label={inside ? 'Thêm nhanh' : 'Tạo Không gian mới'}>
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
          router.push(spaceUrl(created.id));
        }}
      />
    )}
    </>
  );
}
