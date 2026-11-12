'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Archive, History, MoreHorizontal, Pin, PinOff, Settings, SlidersHorizontal, Trash2, Users } from 'lucide-react';
import type { Space } from '@/lib/spaces-api';
import { useDeleteSpace, useUpdateSpace } from '@/hooks/useSpaces';
import { useScope } from '@/lib/scope-context';
import { usePinnedSpaces } from '@/lib/pinned-spaces';
import { useToast } from '@/components/ui/Toast';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DropdownMenu } from '@/components/ui/DropdownMenu';
import ShareSpaceDialog from './ShareSpaceDialog';
import ActivityDialog from './ActivityDialog';
import SpaceSettingsDialog from './SpaceSettingsDialog';
import styles from './SpaceActions.module.css';

/** Nút ⋯ của một Không gian: chia sẻ, mục tiêu, chức năng, hoạt động, lưu trữ, xoá (spec/10 §6). */
export default function SpaceActions({ space, align = 'right' }: { space: Space; align?: 'left' | 'right' }) {
  const router = useRouter();
  const toast = useToast();
  const { href } = useScope();
  const update = useUpdateSpace();
  const del = useDeleteSpace();
  const pins = usePinnedSpaces();
  const [dlg, setDlg] = useState<null | 'share' | 'activity' | 'settings' | 'delete'>(null);

  const isOwner = !space.role || space.role === 'OWNER';
  const shared = !!space.isShared || (!!space.role && space.role !== 'OWNER');

  const pinned = pins.isPinned(space.id);
  const items = [
    {
      label: pinned ? 'Bỏ ghim khỏi menu' : 'Ghim lên menu',
      icon: pinned ? <PinOff size={14} /> : <Pin size={14} />,
      onClick: () => {
        if (!pins.toggle(space.id)) toast.info('Chỉ ghim được tối đa 5 Không gian. Hãy bỏ ghim một cái trước.');
      },
    },
    { label: isOwner ? 'Chia sẻ & thành viên' : 'Thành viên', icon: <Users size={14} />, onClick: () => setDlg('share') },
    ...(shared ? [{ label: 'Hoạt động', icon: <History size={14} />, onClick: () => setDlg('activity') }] : []),
    ...(isOwner
      ? [
          { label: 'Chức năng', icon: <SlidersHorizontal size={14} />, onClick: () => router.push(href('/tools')) },
          { label: 'Mục tiêu, hạn chót & nhắc đúc kết', icon: <Settings size={14} />, onClick: () => setDlg('settings') },
          {
            label: 'Lưu trữ Không gian',
            icon: <Archive size={14} />,
            onClick: () =>
              update.mutate(
                { id: space.id, payload: { isArchived: true } },
                { onSuccess: () => { toast.info(`Đã lưu trữ «${space.name}»`); router.push('/'); } },
              ),
          },
          { label: 'Xoá Không gian', icon: <Trash2 size={14} />, danger: true, onClick: () => setDlg('delete') },
        ]
      : []),
  ];

  return (
    <>
      <DropdownMenu
        align={align}
        trigger={
          <button type="button" className={styles.btn} aria-label="Tuỳ chọn Không gian">
            <MoreHorizontal size={18} />
          </button>
        }
        items={items}
      />
      {dlg === 'share' && <ShareSpaceDialog spaceId={space.id} spaceName={space.name} onClose={() => setDlg(null)} onLeft={() => router.push('/')} />}
      {dlg === 'activity' && <ActivityDialog spaceId={space.id} spaceName={space.name} onClose={() => setDlg(null)} />}
      <SpaceSettingsDialog
        space={space}
        open={dlg === 'settings'}
        saving={update.isPending}
        onClose={() => setDlg(null)}
        onSave={(payload) => update.mutate({ id: space.id, payload }, { onSuccess: () => { setDlg(null); toast.success('Đã lưu'); } })}
      />
      <ConfirmDialog
        open={dlg === 'delete'}
        title="Xoá Không gian?"
        description={`Xoá «${space.name}»? Các mục bên trong không bị xoá, chúng chuyển sang «Chưa xếp». Muốn giữ lại thì chọn Lưu trữ.`}
        confirmLabel="Xoá Không gian"
        variant="danger"
        onConfirm={() => {
          setDlg(null);
          del.mutate(space.id, { onSuccess: () => { toast.success(`Đã xoá «${space.name}»`); router.push('/'); } });
        }}
        onCancel={() => setDlg(null)}
      />
    </>
  );
}
