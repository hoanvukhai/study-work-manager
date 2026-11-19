'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useDeleteSpace, useUpdateSpace } from '@/hooks/useSpaces';
import type { Space } from '@/lib/spaces-api';
import styles from '@/components/ui/Page.module.css';

/** Tab «Lưu trữ & xoá»: lưu trữ (ẩn, giữ nguyên) hoặc xoá (vào Thùng rác, khôi phục được). */
export default function SpaceDangerPanel({ space }: { space: Space }) {
  const router = useRouter();
  const toast = useToast();
  const update = useUpdateSpace();
  const del = useDeleteSpace();
  const [confirm, setConfirm] = useState(false);
  const shared = !!space.isShared;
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 640 }}>
      <section className={styles.card}>
        <h2>Lưu trữ</h2>
        <p className={styles.hint}>Ẩn Không gian khỏi menu và danh sách nhưng giữ nguyên mọi thứ. Xem lại trong Kho lưu trữ.</p>
        <Button variant="outline" onClick={archive} disabled={update.isPending}>
          Lưu trữ Không gian
        </Button>
      </section>
      <section className={styles.card}>
        <h2>Xoá</h2>
        <p className={styles.hint}>
          Không gian và mọi mục bên trong ({count}) chuyển vào Thùng rác. Khôi phục được ở Cài đặt → Dữ liệu → Thùng rác; xoá vĩnh viễn ở đó.
        </p>
        <Button variant="danger" onClick={() => setConfirm(true)}>
          Xoá Không gian
        </Button>
      </section>
      <ConfirmDialog
        open={confirm}
        title="Xoá Không gian?"
        description={`Xoá «${space.name}» cùng ${count} mục bên trong vào Thùng rác?${shared ? ' Các thành viên sẽ mất quyền truy cập ngay, và mục do họ tạo trong Không gian này cũng đi theo.' : ''} Bạn có thể khôi phục từ Thùng rác.`}
        confirmLabel="Xoá Không gian"
        variant="danger"
        onConfirm={() => {
          setConfirm(false);
          del.mutate(space.id, {
            onSuccess: () => {
              toast.success(`Đã chuyển «${space.name}» vào Thùng rác`);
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
