'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Globe, Plus, Search, Share2 } from 'lucide-react';
import { useCapture } from '@/components/capture/CaptureProvider';
import { useSearch } from '@/components/search/SearchDialog';
import CreateSpaceModal from '@/components/spaces/CreateSpaceModal';
import { useScope } from '@/lib/scope-context';
import { spaceUrl } from '@/lib/space-url';
import FocusButton from '@/components/study/FocusButton';
import NotificationBell from '@/components/notifications/NotificationBell';
import UndoButtons from '@/components/undo/UndoButtons';
import { AiTriggerPill } from '@/components/ai/AiTriggerButton';
import AccountMenu from './AccountMenu';
import SpaceSwitcher from './SpaceSwitcher';
import styles from './SpaceTopBar.module.css';

/**
 * Thanh trên của Không gian (thích ứng theo từng trang):
 * - Cài đặt Không gian (`/space-settings`): liền mạch không viền dưới; ẩn Hoàn tác/Tìm/Thêm nhanh; giữ đồng hồ đang chạy, Thông báo và Avatar.
 * - Tổng quan (`/`): ẩn Hoàn tác & Thêm nhanh để trang sạch thoáng; giữ Tìm kiếm (Ctrl+K), Chia sẻ, đồng hồ đang chạy, Thông báo và Avatar.
 * - Các khu làm việc (`/tasks`, `/notes`, `/calendar`, `/map`, `/review`): hiện đầy đủ Hoàn tác/Làm lại, Tìm, Chia sẻ, Thêm nhanh, đồng hồ đang chạy, Thông báo và Avatar.
 */
export default function SpaceTopBar() {
  const pathname = usePathname();
  const router = useRouter();
  const capture = useCapture();
  const { openSearch } = useSearch();
  const { space, href } = useScope();
  const [creating, setCreating] = useState(false);

  const isOverview = pathname === '/';
  const isSettings = pathname === '/space-settings' || pathname.startsWith('/space-settings/');
  const isNotesZone = pathname === '/notes' || pathname.startsWith('/notes/');
  const isWorkZone = !isOverview && !isSettings;

  return (
    <header className={`${styles.bar}${isSettings ? ` ${styles.barSeamless}` : ''}`} aria-label="Thanh Không gian">
      <div className={styles.left}>
        <SpaceSwitcher variant="title" onCreate={() => setCreating(true)} />
      </div>
      <div className={styles.right}>
        {isWorkZone && !isNotesZone && <UndoButtons className={styles.iconBtn} />}
        {space && !isSettings && (
          <button
            type="button"
            className={isOverview ? `${styles.searchBtn} ${styles.searchPill}` : styles.searchBtn}
            onClick={openSearch}
            aria-label="Tìm trong Không gian (Ctrl+K)"
            title="Tìm trong Không gian (Ctrl+K)"
          >
            <Search size={15} aria-hidden="true" />
            <span>{isOverview ? 'Tìm trong Không gian…' : 'Tìm'}</span>
            {isOverview && <kbd className={styles.kbd}>Ctrl K</kbd>}
          </button>
        )}
        {space && (!isSettings || space.isPublic) && (
          <Link
            href={href('/space-settings?tab=share')}
            className={`${styles.share} ${space.isPublic ? styles.sharePublic : ''}`}
            title={space.isPublic ? 'Đang công khai: ai có liên kết đều xem được (chỉ xem)' : 'Riêng tư. Bấm để công khai bằng liên kết (chỉ xem)'}
          >
            {space.isPublic ? <Globe size={15} /> : <Share2 size={15} />}
            <span>{space.isPublic ? 'Công khai' : 'Chia sẻ'}</span>
          </Link>
        )}
        {space && isWorkZone && (
          <button type="button" className={styles.add} onClick={() => capture.quick()} title="Thêm nhanh một việc, ghi chú hoặc sự kiện vào Không gian này">
            <Plus size={16} />
            <span>Thêm nhanh</span>
          </button>
        )}
        <FocusButton className={styles.iconBtn} onlyWhenActive />
        <AiTriggerPill label="AI" />
        <NotificationBell />
        <AccountMenu compact placement="down-end" />
      </div>
      {creating && (
        <CreateSpaceModal
          onClose={() => setCreating(false)}
          onCreated={(created) => {
            setCreating(false);
            router.push(spaceUrl(created.id));
          }}
        />
      )}
    </header>
  );
}
