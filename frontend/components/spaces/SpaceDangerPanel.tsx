'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useDeleteSpace, useRestoreSpace, useUpdateSpace } from '@/hooks/useSpaces';
import type { Space } from '@/lib/spaces-api';
import styles from './SpaceSettings.module.css';

/** Tab «Lưu trữ & xoá»: lưu trữ (ẩn, giữ nguyên) hoặc xoá (vào Thùng rác, khôi phục được trong 30 ngày). */
export default function SpaceDangerPanel({ space }: { space: Space }) {
  const router = useRouter();
  const toast = useToast();
  const update = useUpdateSpace();
  const del = useDeleteSpace();
  const restore = useRestoreSpace();
  const [confirm, setConfirm] = useState(false);
  const count = space._count?.spaceObjects ?? 0;

  const archive = () =>
    update.mutate(
      { id: space.id, payload: { isArchived: true } },
      {
        onSuccess: () => {
          toast.info(`Đã lưu trữ «${space.name}»`);
          router.push('/spaces');
        },
        onError: (e) => toast.error(e instanceof Error ? e.message : 'Không lưu trữ được'),
      },
    );

  return (
    <div className={styles.tabPanel}>
      <div className={styles.sectionGroup}>
        <p className={styles.sectionLabel}>Vòng đời Không gian</p>
        <section className={styles.panelCard}>
          <div className={styles.dangerRow}>
            <div className={styles.dangerInfo}>
              <h2>Lưu trữ Không gian</h2>
              <p>Ẩn Không gian khỏi menu và danh sách chính nhưng giữ nguyên toàn bộ dữ liệu. Bạn có thể mở lại bất cứ lúc nào từ Kho lưu trữ.</p>
            </div>
            <Button variant="outline" onClick={archive} disabled={update.isPending}>
              Lưu trữ Không gian
            </Button>
          </div>
        </section>

        <section className={`${styles.panelCard} ${styles.dangerCard}`}>
          <div className={styles.dangerRow}>
            <div className={styles.dangerInfo}>
              <h2 className={styles.dangerTitle}>Xoá Không gian</h2>
              <p>
                Chuyển Không gian và toàn bộ {count} mục bên trong vào Thùng rác. Có thể khôi phục trong vòng 30 ngày trước khi tự động xoá vĩnh viễn.
              </p>
            </div>
            <Button variant="danger" onClick={() => setConfirm(true)}>
              Xoá Không gian
            </Button>
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={confirm}
        title="Xoá Không gian?"
        description={`Xoá «${space.name}» cùng ${count} mục bên trong vào Thùng rác?${space.isPublic ? ' Liên kết công khai sẽ thôi mở được (khôi phục thì mở lại).' : ''} Bạn có thể khôi phục từ Thùng rác.`}
        confirmLabel="Xoá Không gian"
        variant="danger"
        onConfirm={() => {
          setConfirm(false);
          del.mutate(space.id, {
            onSuccess: () => {
              toast.success(`Đã chuyển «${space.name}» vào Thùng rác`, {
                undoText: 'Hoàn tác',
                onUndo: () =>
                  restore.mutate(space.id, {
                    onSuccess: () => toast.info(`Đã khôi phục «${space.name}»`),
                    onError: () => toast.error('Không hoàn tác được. Khôi phục ở Thùng rác.'),
                  }),
                duration: 8000,
              });
              router.push('/spaces');
            },
            onError: (e) => toast.error(e instanceof Error ? e.message : 'Không xoá được'),
          });
        }}
        onCancel={() => setConfirm(false)}
      />
    </div>
  );
}
