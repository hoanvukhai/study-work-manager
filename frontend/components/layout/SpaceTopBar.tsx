'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bell, Plus, UserPlus } from 'lucide-react';
import { useCapture } from '@/components/capture/CaptureProvider';
import CreateSpaceModal from '@/components/spaces/CreateSpaceModal';
import { useMembers } from '@/hooks/useCollab';
import { useUnreadCount } from '@/hooks/useNotifications';
import { useScope } from '@/lib/scope-context';
import { spaceUrl } from '@/lib/space-url';
import FocusButton from '@/components/study/FocusButton';
import AccountMenu from './AccountMenu';
import SpaceSwitcher from './SpaceSwitcher';
import styles from './SpaceTopBar.module.css';

const initial = (name: string) => (name || 'U').trim().split(/\s+/).pop()?.charAt(0).toUpperCase() || 'U';

/**
 * Thanh trên của Không gian (plan/12 8.2): ô biểu tượng màu Không gian + tên ▾ để đổi Không gian, nhãn «Chỉ xem».
 * Bên phải: thành viên, Chia sẻ (chủ), «Thêm nhanh» (trừ người chỉ xem; mỗi khu còn có cách thêm riêng ngay trong trang),
 * đồng hồ Tập trung (khi bật), chuông Thông báo, tài khoản.
 */
export default function SpaceTopBar() {
  const router = useRouter();
  const capture = useCapture();
  const { space, spaceId, href } = useScope();
  const [creating, setCreating] = useState(false);
  const { data: unread } = useUnreadCount();
  const unreadCount = unread?.unreadCount ?? 0;
  const shared = !!space?.isShared || (!!space?.role && space.role !== 'OWNER');
  const { data: members } = useMembers(shared && spaceId ? spaceId : '');
  const people = members?.members ?? [];
  const isOwner = !!space && (!space.role || space.role === 'OWNER');
  const canAdd = !!space && space.role !== 'VIEWER';

  return (
    <header className={styles.bar} aria-label="Thanh Không gian">
      <div className={styles.left}>
        <SpaceSwitcher variant="title" onCreate={() => setCreating(true)} />
        {space?.role === 'VIEWER' && <span className={styles.viewer}>Chỉ xem</span>}
      </div>
      <div className={styles.right}>
        {people.length > 1 && (
          <Link href={href('/space-settings?tab=members')} className={styles.people} aria-label={`${people.length} thành viên`} title={people.map((m) => m.fullName).join(', ')}>
            {people.slice(0, 3).map((m) => (
              <span key={m.userId} className={styles.face}>
                {initial(m.fullName)}
              </span>
            ))}
            {people.length > 3 && <span className={`${styles.face} ${styles.more}`}>+{people.length - 3}</span>}
          </Link>
        )}
        {isOwner && (
          <Link href={href('/space-settings?tab=members')} className={styles.share} title="Mời người khác vào Không gian này">
            <UserPlus size={16} />
            <span>Chia sẻ</span>
          </Link>
        )}
        {canAdd && (
          <button type="button" className={styles.add} onClick={() => capture.quick()} title="Thêm nhanh một việc, ghi chú, sự kiện hoặc tài liệu vào Không gian này">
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
