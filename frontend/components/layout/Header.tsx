'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Menu, Search, Settings as SettingsIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useLayout } from '@/lib/layout-context';
import { useScope } from '@/lib/scope-context';
import NotificationBell from '@/components/notifications/NotificationBell';
import FocusButton from '@/components/study/FocusButton';
import { useCapture } from '@/components/capture/CaptureProvider';
import ObjectDetailDrawer from '../objects/ObjectDetailDrawer';
import CommandPalette from './CommandPalette';
import SpaceSwitcher from './SpaceSwitcher';
import CreateSpaceModal from '../spaces/CreateSpaceModal';
import { useCommandPalette } from './useCommandPalette';
import styles from './Header.module.css';
import { spaceUrl } from '@/lib/space-url';

/**
 * Thanh trên (chỉ điện thoại; máy tính chỉ dùng thanh trái).
 * Ngoài: ☰ · Trang chủ · Tìm · Thông báo. Trong: ← · «Đồ án ▾» · Tìm · Thông báo · ⚙ (plan/14 §3.13).
 */
export default function Header() {
  const { toggleSidebar } = useLayout();
  const { level, space, href, leave } = useScope();
  const router = useRouter();
  const capture = useCapture();
  const palette = useCommandPalette();
  const [createSpace, setCreateSpace] = useState(false);
  const [drawerObjectId, setDrawerObjectId] = useState<string | null>(null);
  const inside = level === 'inside' && !!space;

  return (
    <header className={`${styles.header} ${inside ? styles.inSpace : ''}`}>
      <div className={styles.leftSection}>
        {inside ? (
          <button className={styles.menuBtn} onClick={() => leave()} aria-label="Về Trang chủ">
            <ArrowLeft size={20} />
          </button>
        ) : (
          <button className={styles.menuBtn} onClick={toggleSidebar} aria-label="Mở thanh điều hướng">
            <Menu size={20} />
          </button>
        )}
        <div className={styles.picker}>
          {inside ? <SpaceSwitcher onCreate={() => setCreateSpace(true)} /> : <strong>Trang chủ</strong>}
        </div>
      </div>

      <div className={styles.rightSection}>
        <button className={styles.iconBtn} onClick={() => palette.setOpen(true)} aria-label="Tìm kiếm" title="Tìm kiếm">
          <Search size={18} />
        </button>
        <FocusButton className={styles.iconBtn} />
        <NotificationBell />
        {inside && (
          <Link href={href('/space-settings')} className={styles.iconBtn} aria-label="Cài đặt Không gian" title="Cài đặt Không gian">
            <SettingsIcon size={18} />
          </Link>
        )}
      </div>

      <CommandPalette isOpen={palette.open} onClose={() => palette.setOpen(false)} onSelectObject={(id) => setDrawerObjectId(id)} onCreateObject={inside && space?.role !== 'VIEWER' ? () => capture.open() : undefined} />
      {drawerObjectId && <ObjectDetailDrawer objectId={drawerObjectId} onClose={() => setDrawerObjectId(null)} onSelectObject={(id) => setDrawerObjectId(id)} />}
      {createSpace && (
        <CreateSpaceModal
          onClose={() => setCreateSpace(false)}
          onCreated={(created) => {
            setCreateSpace(false);
            router.push(spaceUrl(created.id));
          }}
        />
      )}
    </header>
  );
}
