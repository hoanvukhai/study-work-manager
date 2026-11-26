'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Menu, Search, Settings as SettingsIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useLayout } from '@/lib/layout-context';
import { useScope } from '@/lib/scope-context';
import { useSearch } from '@/components/search/SearchDialog';
import NotificationBell from '@/components/notifications/NotificationBell';
import FocusButton from '@/components/study/FocusButton';
import UndoButtons from '@/components/undo/UndoButtons';
import { AiTriggerIcon } from '@/components/ai/AiTriggerButton';
import SpaceSwitcher from './SpaceSwitcher';
import CreateSpaceModal from '../spaces/CreateSpaceModal';
import styles from './Header.module.css';
import { spaceUrl } from '@/lib/space-url';

/**
 * Thanh trên (chỉ điện thoại; máy tính dùng thanh trái ở ngoài, thanh biểu tượng + thanh trên ở trong).
 * Ngoài: ☰ · Trang chủ · Thông báo. Trong: ← · «Đồ án ▾» · 🔍 · ↶ ↷ · đồng hồ Tập trung (khi bật) · Thông báo · ⚙ (plan/14 §3.13, QD-91).
 */
export default function Header() {
  const { toggleSidebar } = useLayout();
  const { level, space, href, leave } = useScope();
  const { openSearch } = useSearch();
  const router = useRouter();
  const [createSpace, setCreateSpace] = useState(false);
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
        {inside && (
          <button
            type="button"
            className={styles.iconBtn}
            onClick={openSearch}
            aria-label="Tìm trong Không gian (Ctrl+K)"
            title="Tìm trong Không gian (Ctrl+K)"
          >
            <Search size={18} aria-hidden="true" />
          </button>
        )}
        {inside && <UndoButtons className={styles.iconBtn} />}
        <FocusButton className={styles.iconBtn} />
        <AiTriggerIcon />
        <NotificationBell />
        {inside && (
          <Link href={href('/space-settings')} className={styles.iconBtn} aria-label="Cài đặt Không gian" title="Cài đặt Không gian">
            <SettingsIcon size={18} />
          </Link>
        )}
      </div>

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
