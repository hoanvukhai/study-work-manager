'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { MoreHorizontal, Pin, PinOff, Settings } from 'lucide-react';
import type { Space } from '@/lib/spaces-api';
import { usePinnedSpaces } from '@/lib/pinned-spaces';
import { useToast } from '@/components/ui/Toast';
import { DropdownMenu } from '@/components/ui/DropdownMenu';
import styles from './SpaceActions.module.css';
import { spaceUrl } from '@/lib/space-url';

/** Nút ⋯ trên thẻ Không gian: ghim lên menu, mở cài đặt. Phần còn lại nằm ở Cài đặt Không gian (plan/14 §3.7). */
export default function SpaceActions({ space, align = 'right' }: { space: Space; align?: 'left' | 'right' }) {
  const router = useRouter();
  const toast = useToast();
  const pins = usePinnedSpaces();
  const pinned = pins.isPinned(space.id);
  const items = [
    {
      label: pinned ? 'Bỏ ghim khỏi menu' : 'Ghim lên menu',
      icon: pinned ? <PinOff size={14} /> : <Pin size={14} />,
      onClick: () => {
        if (!pins.toggle(space.id)) toast.info('Chỉ ghim được tối đa 5 Không gian. Hãy bỏ ghim một cái trước.');
      },
    },
    { label: 'Cài đặt Không gian', icon: <Settings size={14} />, onClick: () => router.push(spaceUrl(space.id, '/space-settings')) },
  ];
  return (
    <DropdownMenu
      align={align}
      trigger={
        <button type="button" className={styles.btn} aria-label="Tuỳ chọn Không gian">
          <MoreHorizontal size={18} />
        </button>
      }
      items={items}
    />
  );
}
