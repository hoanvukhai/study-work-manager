'use client';

import React, { useState } from 'react';
import { Trash2, RotateCcw } from 'lucide-react';
import styles from './Trash.module.css';
import { TRASH_KEEP_DAYS, trashDaysLeft } from '@/lib/objects-api';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';
import { useSpaceTrash, useRestoreSpace, usePurgeSpace } from '@/hooks/useSpaces';

const when = (iso: string) => new Date(iso).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const left = (iso: string | null) => {
  const n = trashDaysLeft(iso);
  return n === 0 ? 'tự xoá hẳn trong hôm nay' : `còn ${n} ngày`;
};

/**
 * Thùng rác tầng ngoài (`/trash`): chỉ quản lý các Không gian đã xoá (giữ 30 ngày trước khi tự xoá hẳn).
 * Ghi chú, Sơ đồ và Bộ thẻ xoá lẻ nằm trong mục «Cài đặt → Thùng rác» của từng Không gian.
 */
export default function TrashPage() {
  const [showEmptyConfirm, setShowEmptyConfirm] = useState(false);
  const [purgeSpaceId, setPurgeSpaceId] = useState<string | null>(null);
  const [emptying, setEmptying] = useState(false);
  const { data: trashedSpaces = [], isLoading } = useSpaceTrash();
  const restoreSpaceMut = useRestoreSpace();
  const purgeSpaceMut = usePurgeSpace();
  const toast = useToast();

  const empty = trashedSpaces.length === 0;

  const handleRestoreSpace = async (id: string, name: string) => {
    try {
      await restoreSpaceMut.mutateAsync(id);
      toast.success(`Đã khôi phục «${name}» cùng các mục bên trong`);
    } catch {
      toast.error('Không thể khôi phục Không gian');
    }
  };

  const handlePurgeSpace = async () => {
    if (!purgeSpaceId) return;
    try {
      await purgeSpaceMut.mutateAsync(purgeSpaceId);
      setPurgeSpaceId(null);
      toast.success('Đã xoá vĩnh viễn Không gian');
    } catch {
      toast.error('Không thể xoá Không gian');
    }
  };

  const handleEmptyTrash = async () => {
    setEmptying(true);
    try {
      await Promise.all(trashedSpaces.map((sp) => purgeSpaceMut.mutateAsync(sp.id)));
      setShowEmptyConfirm(false);
      toast.success('Đã dọn sạch Thùng rác Không gian');
    } catch {
      toast.error('Không thể dọn sạch Thùng rác');
    } finally {
      setEmptying(false);
    }
  };

  return (
    <div className={styles.pageShell}>
      <header className={styles.headerBand}>
        <div className={styles.headerInner}>
          <div className={styles.titleArea}>
            <h1 className={styles.title}>
              <span className={styles.titleBadge} aria-hidden>
                <Trash2 size={20} />
              </span>
              Thùng rác
            </h1>
            <p className={styles.subtitle}>
              Không gian đã xoá nằm ở đây {TRASH_KEEP_DAYS} ngày rồi tự xoá hẳn. Ghi chú, Sơ đồ và Bộ thẻ của từng Không gian nằm trong mục «Cài đặt → Thùng rác» bên trong Không gian đó.
            </p>
          </div>

          {!empty && (
            <Button
              variant="outline"
              style={{ color: 'var(--danger)', borderColor: 'var(--danger)' }}
              onClick={() => setShowEmptyConfirm(true)}
              disabled={emptying || purgeSpaceMut.isPending}
            >
              <Trash2 size={16} /> Dọn sạch Thùng rác
            </Button>
          )}
        </div>
      </header>

      <div className={styles.stageViewport}>
        <div className={styles.container}>
          {isLoading ? (
            <div className={styles.list}>
              <Skeleton height="64px" />
              <Skeleton height="64px" />
            </div>
          ) : empty ? (
            <div className={styles.emptyWrap}>
              <EmptyState
                icon={<Trash2 size={36} />}
                title="Thùng rác trống"
                description="Không gian bạn xoá sẽ nằm ở đây 30 ngày trước khi xoá hẳn."
              />
            </div>
          ) : (
            <section aria-label="Không gian đã xoá" className={styles.group}>
              <h2 className={styles.groupTitle}>Không gian đã xoá · {trashedSpaces.length}</h2>
              <div className={styles.list}>
                {trashedSpaces.map((sp) => (
                  <div key={sp.id} className={styles.itemCard}>
                    <div className={styles.itemLeft}>
                      <span className={styles.spaceIconBox} aria-hidden>
                        {sp.icon || '📁'}
                      </span>
                      <div className={styles.itemInfo}>
                        <span className={styles.itemTitle}>{sp.name}</span>
                        <div className={styles.itemMeta}>
                          <span className={styles.metaPill}>{sp._count.spaceObjects} mục bên trong</span>
                          <span>xoá {when(sp.deletedAt)}</span>
                          <span className={styles.left}>{left(sp.deletedAt)}</span>
                        </div>
                      </div>
                    </div>
                    <div className={styles.itemActions}>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleRestoreSpace(sp.id, sp.name)}
                        disabled={restoreSpaceMut.isPending}
                      >
                        <RotateCcw size={14} /> Khôi phục
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        style={{ color: 'var(--danger)' }}
                        onClick={() => setPurgeSpaceId(sp.id)}
                      >
                        <Trash2 size={14} /> Xoá vĩnh viễn
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>

      <ConfirmDialog
        isOpen={showEmptyConfirm}
        title="Dọn sạch Thùng rác Không gian?"
        message="Mọi Không gian đã xoá cùng dữ liệu bên trong sẽ bị xoá vĩnh viễn, không thể khôi phục. Bạn có chắc chắn?"
        confirmLabel="Dọn sạch"
        cancelLabel="Hủy"
        variant="danger"
        onConfirm={handleEmptyTrash}
        onCancel={() => setShowEmptyConfirm(false)}
      />

      <ConfirmDialog
        isOpen={Boolean(purgeSpaceId)}
        title="Xoá vĩnh viễn Không gian này?"
        message="Không gian và mọi mục bên trong sẽ bị xoá hoàn toàn, không thể khôi phục."
        confirmLabel="Xoá vĩnh viễn"
        cancelLabel="Hủy"
        variant="danger"
        onConfirm={handlePurgeSpace}
        onCancel={() => setPurgeSpaceId(null)}
      />
    </div>
  );
}
