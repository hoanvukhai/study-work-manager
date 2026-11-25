'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bell, Globe, Plus, Search, Share2 } from 'lucide-react';
import { useCapture } from '@/components/capture/CaptureProvider';
import { useSearch } from '@/components/search/SearchDialog';
import CreateSpaceModal from '@/components/spaces/CreateSpaceModal';
import { useUnreadCount } from '@/hooks/useNotifications';
import { useScope } from '@/lib/scope-context';
import { spaceUrl } from '@/lib/space-url';
import FocusButton from '@/components/study/FocusButton';
import UndoButtons from '@/components/undo/UndoButtons';
import AccountMenu from './AccountMenu';
import SpaceSwitcher from './SpaceSwitcher';
import styles from './SpaceTopBar.module.css';

/**
 * Thanh trên của Không gian (plan/12 8.2): ô biểu tượng màu Không gian + tên ▾ để đổi Không gian.
 * Bên phải: ↶ ↷ (hoàn tác, làm lại trong phiên), Chia sẻ (Riêng tư / Công khai), «Thêm nhanh» (mỗi khu còn có cách
 * thêm riêng ngay trong trang), đồng hồ Tập trung (khi bật), chuông Thông báo, tài khoản.
 */
export default function SpaceTopBar() {
  const router = useRouter();
  const capture = useCapture();
  const { openSearch } = useSearch();
  const { space, href } = useScope();
  const [creating, setCreating] = useState(false);
  const { data: unread } = useUnreadCount();
  const unreadCount = unread?.unreadCount ?? 0;

  return (
    <header className={styles.bar} aria-label="Thanh Không gian">
      <div className={styles.left}>
        <SpaceSwitcher variant="title" onCreate={() => setCreating(true)} />
      </div>
      <div className={styles.right}>
        <UndoButtons className={styles.iconBtn} />
        {space && (
          <button
            type="button"
            className={styles.searchBtn}
            onClick={openSearch}
            aria-label="Tìm trong Không gian (Ctrl+K)"
            title="Tìm trong Không gian (Ctrl+K)"
          >
            <Search size={16} aria-hidden="true" />
            <span>Tìm</span>
          </button>
        )}
        {space && (
          <Link
            href={href('/space-settings?tab=share')}
            className={styles.share}
            title={space.isPublic ? 'Đang công khai: ai có liên kết đều xem được (chỉ xem)' : 'Riêng tư. Bấm để công khai bằng liên kết (chỉ xem)'}
          >
            {space.isPublic ? <Globe size={16} /> : <Share2 size={16} />}
            <span>{space.isPublic ? 'Công khai' : 'Chia sẻ'}</span>
          </Link>
        )}
        {space && (
          <button type="button" className={styles.add} onClick={() => capture.quick()} title="Thêm nhanh một việc, ghi chú, sự kiện hoặc liên kết vào Không gian này">
            <Plus size={16} />
            <span>Thêm nhanh</span>
          </button>
        )}
        <FocusButton className={styles.iconBtn} />
        <Link href="/notifications" className={styles.iconBtn} aria-label={unreadCount > 0 ? `Thông báo, ${unreadCount} chưa đọc` : 'Thông báo'} title="Thông báo">
          <Bell size={18} />
          {unreadCount > 0 && <span className={styles.badge}>{unreadCount > 99 ? '99+' : unreadCount}</span>}
        </Link>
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
