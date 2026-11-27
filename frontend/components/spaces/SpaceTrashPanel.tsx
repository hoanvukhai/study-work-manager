'use client';

import React, { useMemo, useState } from 'react';
import { FileText, GitBranch, Layers, Link2, PenTool, RotateCcw, Trash2 } from 'lucide-react';
import { useDeleteObject, useEmptyTrash, useObjects, useUpdateObjectLifecycle } from '@/hooks/useObjects';
import { type AppObject, TRASH_KEEP_DAYS, trashDaysLeft } from '@/lib/objects-api';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import shared from './SpaceSettings.module.css';
import styles from './SpaceTrashPanel.module.css';

type FilterKind = 'all' | 'NOTE' | 'DECK';

const when = (iso: string) =>
  new Date(iso).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

const left = (iso: string | null) => {
  const n = trashDaysLeft(iso);
  return n === 0 ? 'tự xoá hẳn trong hôm nay' : `còn ${n} ngày`;
};

function kindMeta(obj: AppObject): { label: string; icon: React.ReactNode; color: string } {
  if (obj.type === 'DECK') {
    return { label: 'Bộ thẻ', icon: <Layers size={16} />, color: 'var(--tag-deck-text)' };
  }
  const meta = obj.metadata && typeof obj.metadata === 'object' ? (obj.metadata as Record<string, unknown>) : null;
  if (meta?.kind === 'diagram' || meta?.kind === 'whiteboard') {
    if (meta.diagramType === 'whiteboard' || meta.kind === 'whiteboard') {
      return { label: 'Bảng vẽ', icon: <PenTool size={16} />, color: 'var(--tag-deck-text)' };
    }
    return { label: 'Sơ đồ tư duy', icon: <GitBranch size={16} />, color: 'var(--tag-deck-text)' };
  }
  if (obj.url) {
    return { label: 'Liên kết', icon: <Link2 size={16} />, color: 'var(--tag-note-text)' };
  }
  return { label: 'Ghi chú', icon: <FileText size={16} />, color: 'var(--tag-note-text)' };
}

/**
 * Thùng rác riêng của Không gian: chỉ lưu giữ tài sản tri thức dài hạn (`NOTE` — Ghi chú / Liên kết / Sơ đồ, và `DECK` — Bộ thẻ)
 * trong 30 ngày. Công việc và Sự kiện chỉ dùng hoàn tác tức thì trong phiên (↶ / Ctrl+Z) nên không xuất hiện ở đây.
 */
export default function SpaceTrashPanel({ space }: { space: { id: string; name: string } }) {
  const { data: raw = [], isLoading } = useObjects({ lifecycle: 'TRASH', spaceId: space.id });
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
        .filter((o) => o.type === 'NOTE' || o.type === 'DECK')
        .sort((a, b) => (b.deletedAt ?? '').localeCompare(a.deletedAt ?? '')),
    [raw],
  );

  const noteCount = useMemo(() => items.filter((o) => o.type === 'NOTE').length, [items]);
  const deckCount = useMemo(() => items.filter((o) => o.type === 'DECK').length, [items]);
  const shown = useMemo(() => (filter === 'all' ? items : items.filter((o) => o.type === filter)), [items, filter]);

  const handleRestore = async (obj: AppObject) => {
    try {
      await restoreMut.mutateAsync({ id: obj.id, action: 'RESTORE' });
      toast.success(`Đã khôi phục «${obj.title}»`);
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

  const handleEmptySpaceTrash = async () => {
    try {
      await emptyMut.mutateAsync(space.id);
      setShowEmptyConfirm(false);
      toast.success(`Đã dọn sạch Thùng rác của «${space.name}»`);
    } catch {
      toast.error('Không thể dọn sạch Thùng rác Không gian');
    }
  };

  return (
    <div className={shared.tabPanel}>
      <section className={shared.sectionGroup} aria-label="Thùng rác Không gian">
        <div className={styles.headBar}>
          <div>
            <h2 className={shared.sectionLabel}>Tài liệu & Bộ thẻ đã xoá</h2>
            <p className={shared.sectionHint}>
              Ghi chú, Sơ đồ, Liên kết và Bộ thẻ xoá trong Không gian này được giữ {TRASH_KEEP_DAYS} ngày trước khi tự xoá hẳn. Công việc và Sự kiện chỉ dùng hoàn tác nhanh trong phiên (↶ hoặc Ctrl+Z).
            </p>
          </div>
          {items.length > 0 && (
            <Button
              size="sm"
              variant="outline"
              style={{ color: 'var(--danger)', borderColor: 'var(--danger)', flexShrink: 0 }}
              onClick={() => setShowEmptyConfirm(true)}
              disabled={emptyMut.isPending}
            >
              <Trash2 size={14} /> Dọn sạch Thùng rác
            </Button>
          )}
        </div>

        {items.length > 0 && (
          <div className={styles.filters} role="group" aria-label="Lọc theo loại mục">
            <button
              type="button"
              className={`${styles.filterChip} ${filter === 'all' ? styles.filterChipOn : ''}`}
              aria-pressed={filter === 'all'}
              onClick={() => setFilter('all')}
            >
              Tất cả <span className={styles.chipCount}>{items.length}</span>
            </button>
            <button
              type="button"
              className={`${styles.filterChip} ${filter === 'NOTE' ? styles.filterChipOn : ''}`}
              aria-pressed={filter === 'NOTE'}
              onClick={() => setFilter('NOTE')}
            >
              Ghi chú & Sơ đồ <span className={styles.chipCount}>{noteCount}</span>
            </button>
            <button
              type="button"
              className={`${styles.filterChip} ${filter === 'DECK' ? styles.filterChipOn : ''}`}
              aria-pressed={filter === 'DECK'}
              onClick={() => setFilter('DECK')}
            >
              Bộ thẻ <span className={styles.chipCount}>{deckCount}</span>
            </button>
          </div>
        )}

        <div className={shared.panelCard}>
          {isLoading ? (
            <div className={styles.list}>
              <Skeleton height="52px" />
              <Skeleton height="52px" />
            </div>
          ) : items.length === 0 ? (
            <div className={styles.empty}>
              <span className={styles.emptyIcon} aria-hidden="true">
                <Trash2 size={24} />
              </span>
              <p className={styles.emptyTitle}>Thùng rác Không gian trống</p>
              <p className={styles.emptySub}>Chưa có Ghi chú, Sơ đồ hay Bộ thẻ nào bị xoá trong «{space.name}».</p>
            </div>
          ) : shown.length === 0 ? (
            <p className={styles.emptySub}>Không có mục nào thuộc nhóm lọc này.</p>
          ) : (
            <ul className={styles.list} aria-label={`Đã xoá trong ${space.name}`}>
              {shown.map((obj) => {
                const meta = kindMeta(obj);
                return (
                  <li key={obj.id} className={styles.row}>
                    <div className={styles.rowLeft}>
                      <span className={styles.typeIcon} style={{ color: meta.color }} aria-hidden="true">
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
                        <RotateCcw size={14} /> Khôi phục
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        style={{ color: 'var(--danger)' }}
                        onClick={() => setDeleteTarget(obj)}
                        aria-label={`Xoá vĩnh viễn «${obj.title}»`}
                      >
                        <Trash2 size={14} /> Xoá vĩnh viễn
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Xoá vĩnh viễn mục này?"
        message={`«${deleteTarget?.title ?? ''}» sẽ bị xoá hoàn toàn khỏi Không gian và không thể khôi phục. Bạn có chắc chắn?`}
        confirmLabel="Xoá vĩnh viễn"
        cancelLabel="Hủy"
        variant="danger"
        onConfirm={handlePermanentDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        isOpen={showEmptyConfirm}
        title="Dọn sạch Thùng rác Không gian?"
        message={`Mọi Ghi chú, Sơ đồ và Bộ thẻ trong Thùng rác của «${space.name}» sẽ bị xoá vĩnh viễn, không thể khôi phục.`}
        confirmLabel="Dọn sạch"
        cancelLabel="Hủy"
        variant="danger"
        onConfirm={handleEmptySpaceTrash}
        onCancel={() => setShowEmptyConfirm(false)}
      />
    </div>
  );
}
