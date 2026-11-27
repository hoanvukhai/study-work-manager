'use client';

import React, { useMemo, useState } from 'react';
import { FileText, GitBranch, Info, Link2, PenTool, RotateCcw, Trash2 } from 'lucide-react';
import { useDeleteObject, useEmptyTrash, useObjects, useUpdateObjectLifecycle } from '@/hooks/useObjects';
import { type AppObject, TRASH_KEEP_DAYS, trashDaysLeft } from '@/lib/objects-api';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import styles from './NotesTrashDialog.module.css';

type FilterKind = 'all' | 'note' | 'link' | 'diagram';

const when = (iso: string) =>
  new Date(iso).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

const left = (iso: string | null) => {
  const n = trashDaysLeft(iso);
  return n === 0 ? 'tự xoá hẳn trong hôm nay' : `còn ${n} ngày`;
};

function classifyNote(obj: AppObject): {
  group: 'note' | 'link' | 'diagram';
  label: string;
  icon: React.ReactNode;
} {
  const meta = obj.metadata && typeof obj.metadata === 'object' ? (obj.metadata as Record<string, unknown>) : null;
  if (meta?.kind === 'diagram' || meta?.kind === 'whiteboard') {
    if (meta.diagramType === 'whiteboard' || meta.kind === 'whiteboard') {
      return { group: 'diagram', label: 'Bảng vẽ', icon: <PenTool size={15} /> };
    }
    return { group: 'diagram', label: 'Sơ đồ tư duy', icon: <GitBranch size={15} /> };
  }
  if (obj.url) {
    return { group: 'link', label: 'Liên kết', icon: <Link2 size={15} /> };
  }
  return { group: 'note', label: 'Ghi chú', icon: <FileText size={15} /> };
}

interface Props {
  open: boolean;
  onClose: () => void;
  spaceId: string;
  spaceName: string;
}

/**
 * Thùng rác riêng của khu Ghi chú trong một Không gian:
 * - Chỉ hiển thị và dọn sạch các mục loại `NOTE` (Ghi chú, Liên kết, Sơ đồ tư duy, Bảng vẽ), không ảnh hưởng Bộ thẻ hay Không gian khác.
 * - Giải thích rõ quy tắc bảo toàn liên kết khi Khôi phục và bảo toàn thẻ ôn tập khi Xoá vĩnh viễn.
 */
export default function NotesTrashDialog({ open, onClose, spaceId, spaceName }: Props) {
  const { data: raw = [], isLoading } = useObjects(
    { lifecycle: 'TRASH', type: 'NOTE', spaceId },
    { enabled: open && Boolean(spaceId) },
  );
  const restoreMut = useUpdateObjectLifecycle();
  const deleteMut = useDeleteObject();
  const emptyMut = useEmptyTrash();
  const toast = useToast();

  const [filter, setFilter] = useState<FilterKind>('all');
  const [deleteTarget, setDeleteTarget] = useState<AppObject | null>(null);
  const [showEmptyConfirm, setShowEmptyConfirm] = useState(false);

  const items = useMemo(
    () =>
      raw
        .filter((o) => o.type === 'NOTE')
        .sort((a, b) => (b.deletedAt ?? '').localeCompare(a.deletedAt ?? '')),
    [raw],
  );

  const counts = useMemo(() => {
    let note = 0;
    let link = 0;
    let diagram = 0;
    for (const o of items) {
      const g = classifyNote(o).group;
      if (g === 'diagram') diagram += 1;
      else if (g === 'link') link += 1;
      else note += 1;
    }
    return { note, link, diagram };
  }, [items]);

  const shown = useMemo(
    () => (filter === 'all' ? items : items.filter((o) => classifyNote(o).group === filter)),
    [items, filter],
  );

  const handleRestore = async (obj: AppObject) => {
    try {
      await restoreMut.mutateAsync({ id: obj.id, action: 'RESTORE' });
      toast.success(`Đã khôi phục «${obj.title}» cùng các liên kết cũ`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể khôi phục mục');
    }
  };

  const handlePermanentDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMut.mutateAsync(deleteTarget.id);
      toast.success(`Đã xoá vĩnh viễn «${deleteTarget.title}»`);
      setDeleteTarget(null);
    } catch {
      toast.error('Không thể xoá vĩnh viễn mục');
    }
  };

  const handleEmptyNotesTrash = async () => {
    try {
      await emptyMut.mutateAsync({ spaceId, type: 'NOTE' });
      setShowEmptyConfirm(false);
      toast.success(`Đã dọn sạch Thùng rác Ghi chú của «${spaceName}»`);
    } catch {
      toast.error('Không thể dọn sạch Thùng rác Ghi chú');
    }
  };

  return (
    <>
      <Dialog
        open={open}
        onClose={onClose}
        title="Thùng rác Ghi chú"
        description={`Ghi chú, Liên kết và Sơ đồ đã xoá trong «${spaceName}» (lưu giữ ${TRASH_KEEP_DAYS} ngày).`}
        maxWidth={680}
        footer={
          <div className={styles.footerBar}>
            <div>
              {items.length > 0 && (
                <Button
                  size="sm"
                  variant="outline"
                  style={{ color: 'var(--danger)', borderColor: 'var(--danger)' }}
                  onClick={() => setShowEmptyConfirm(true)}
                  disabled={emptyMut.isPending}
                >
                  <Trash2 size={14} /> Dọn sạch Thùng rác Ghi chú
                </Button>
              )}
            </div>
            <Button size="sm" variant="outline" onClick={onClose}>
              Xong
            </Button>
          </div>
        }
      >
        <div className={styles.body}>
          <div className={styles.infoBanner}>
            <Info size={15} className={styles.infoIcon} aria-hidden="true" />
            <span>
              <strong>Khôi phục</strong> sẽ tự động nối lại các liên kết cũ với Công việc, Sự kiện và vị trí trên Bản đồ.{' '}
              <strong>Xoá vĩnh viễn</strong> sẽ gỡ bỏ các đường nối nhưng vẫn giữ nguyên thẻ ôn tập đã tạo trong Bộ thẻ.
            </span>
          </div>

          {items.length > 0 && (
            <div className={styles.filters} role="group" aria-label="Lọc mục trong Thùng rác Ghi chú">
              {(
                [
                  { id: 'all', label: 'Tất cả', count: items.length },
                  { id: 'note', label: 'Ghi chú', count: counts.note },
                  { id: 'link', label: 'Liên kết', count: counts.link },
                  { id: 'diagram', label: 'Sơ đồ', count: counts.diagram },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`${styles.filterChip} ${filter === f.id ? styles.filterChipOn : ''}`}
                  aria-pressed={filter === f.id}
                  onClick={() => setFilter(f.id)}
                >
                  {f.label} <span className={styles.chipCount}>{f.count}</span>
                </button>
              ))}
            </div>
          )}

          {isLoading ? (
            <div className={styles.list}>
              <Skeleton height="54px" />
              <Skeleton height="54px" />
            </div>
          ) : items.length === 0 ? (
            <div className={styles.empty}>
              <span className={styles.emptyIcon} aria-hidden="true">
                <Trash2 size={24} />
              </span>
              <p className={styles.emptyTitle}>Thùng rác Ghi chú trống</p>
              <p className={styles.emptySub}>Ghi chú, Liên kết hoặc Sơ đồ bạn xoá trong Không gian này sẽ nằm ở đây 30 ngày.</p>
            </div>
          ) : shown.length === 0 ? (
            <div className={styles.empty}>
              <p className={styles.emptySub}>Không có mục nào thuộc nhóm lọc này.</p>
            </div>
          ) : (
            <ul className={styles.list} aria-label="Danh sách Ghi chú trong Thùng rác">
              {shown.map((obj) => {
                const meta = classifyNote(obj);
                return (
                  <li key={obj.id} className={styles.row}>
                    <div className={styles.rowLeft}>
                      <span className={styles.typeIcon} aria-hidden="true">
                        {meta.icon}
                      </span>
                      <div className={styles.info}>
                        <span className={styles.title}>{obj.title}</span>
                        <div className={styles.meta}>
                          <span className={styles.kindBadge}>{meta.label}</span>
                          {obj.deletedAt && <span>xoá {when(obj.deletedAt)}</span>}
                          <span className={styles.daysLeft}>{left(obj.deletedAt)}</span>
                        </div>
                      </div>
                    </div>
                    <div className={styles.actions}>
                      <Button size="sm" variant="outline" onClick={() => void handleRestore(obj)} disabled={restoreMut.isPending}>
                        <RotateCcw size={13} /> Khôi phục
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        style={{ color: 'var(--danger)' }}
                        onClick={() => setDeleteTarget(obj)}
                        aria-label={`Xoá vĩnh viễn «${obj.title}»`}
                      >
                        <Trash2 size={13} /> Xoá hẳn
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Dialog>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Xoá vĩnh viễn mục này?"
        message={`«${deleteTarget?.title ?? ''}» và mọi liên kết tới nó sẽ bị xoá hoàn toàn, không thể khôi phục. Thẻ ôn tập đã tạo trong Bộ thẻ vẫn được giữ lại.`}
        confirmLabel="Xoá vĩnh viễn"
        cancelLabel="Hủy"
        variant="danger"
        onConfirm={handlePermanentDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        isOpen={showEmptyConfirm}
        title="Dọn sạch Thùng rác Ghi chú?"
        message={`Toàn bộ Ghi chú, Liên kết và Sơ đồ trong Thùng rác của «${spaceName}» sẽ bị xoá vĩnh viễn (Bộ thẻ đã xoá không bị ảnh hưởng). Bạn có chắc chắn?`}
        confirmLabel="Dọn sạch"
        cancelLabel="Hủy"
        variant="danger"
        onConfirm={handleEmptyNotesTrash}
        onCancel={() => setShowEmptyConfirm(false)}
      />
    </>
  );
}
