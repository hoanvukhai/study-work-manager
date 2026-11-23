'use client';

import React, { useMemo, useState } from 'react';
import { Trash2, RotateCcw, CheckSquare, FileText, Calendar, Link2, Layers } from 'lucide-react';
import styles from './Trash.module.css';
import { useObjects, useUpdateObjectLifecycle, useDeleteObject, useEmptyTrash } from '@/hooks/useObjects';
import { type AppObject, type ObjectType, TRASH_KEEP_DAYS, trashDaysLeft } from '@/lib/objects-api';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';
import { useSpaceTrash, useRestoreSpace, usePurgeSpace } from '@/hooks/useSpaces';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';

const TYPE_CONFIG: Record<ObjectType, { label: string; icon: React.ReactNode; color: string }> = {
  TASK: { label: 'Việc', icon: <CheckSquare size={16} />, color: 'var(--tag-task-text)' },
  NOTE: { label: 'Ghi chú', icon: <FileText size={16} />, color: 'var(--tag-note-text)' },
  EVENT: { label: 'Sự kiện', icon: <Calendar size={16} />, color: 'var(--tag-event-text)' },
  REFERENCE: { label: 'Tài liệu', icon: <Link2 size={16} />, color: 'var(--tag-ref-text)' },
  DECK: { label: 'Bộ thẻ', icon: <Layers size={16} />, color: 'var(--tag-deck-text)' },
};

const when = (iso: string) => new Date(iso).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const left = (iso: string | null) => {
  const n = trashDaysLeft(iso);
  return n === 0 ? 'tự xoá hẳn trong hôm nay' : `còn ${n} ngày`;
};

interface Group {
  key: string;
  name: string;
  icon: string;
  items: AppObject[];
  latest: string;
}

/**
 * Thùng rác ở ngoài (plan/12 «Xoá, hoàn tác và chia sẻ»): Không gian đã xoá, rồi mục đã xoá gom theo Không gian của nó.
 * Mọi thứ nằm đây TRASH_KEEP_DAYS ngày rồi tự xoá hẳn (QD-36). Bên trong Không gian không có Thùng rác riêng:
 * xoá là xoá ngay kèm «Hoàn tác»; muộn hơn thì khôi phục ở đây.
 */
export default function TrashPage() {
  const [selectedObjectId, setSelectedObjectId] = useState<string | null>(null);
  const [showEmptyConfirm, setShowEmptyConfirm] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [purgeSpaceId, setPurgeSpaceId] = useState<string | null>(null);
  const { data: trashedSpaces = [] } = useSpaceTrash();
  const restoreSpaceMut = useRestoreSpace();
  const purgeSpaceMut = usePurgeSpace();
  const { data: objects = [], isLoading } = useObjects({ lifecycle: 'TRASH' });
  const updateLifecycleMutation = useUpdateObjectLifecycle();
  const deleteObjectMutation = useDeleteObject();
  const emptyTrashMutation = useEmptyTrash();
  const toast = useToast();

  // Mục lẻ gom theo Không gian (đang dùng) của nó; nhóm mới xoá gần nhất lên trên
  const groups = useMemo<Group[]>(() => {
    const map = new Map<string, Group>();
    for (const o of objects) {
      const sp = o.spaceObjects?.[0]?.space;
      const key = sp?.id ?? 'none';
      const g = map.get(key) ?? { key, name: sp?.name ?? 'Không thuộc Không gian nào', icon: sp?.icon || '📁', items: [], latest: '' };
      g.items.push(o);
      if ((o.deletedAt ?? '') > g.latest) g.latest = o.deletedAt ?? '';
      map.set(key, g);
    }
    const list = Array.from(map.values());
    for (const g of list) g.items.sort((a, b) => (b.deletedAt ?? '').localeCompare(a.deletedAt ?? ''));
    return list.sort((a, b) => b.latest.localeCompare(a.latest));
  }, [objects]);

  const empty = objects.length === 0 && trashedSpaces.length === 0;

  const handleRestore = async (e: React.MouseEvent, o: AppObject) => {
    e.stopPropagation();
    try {
      await updateLifecycleMutation.mutateAsync({ id: o.id, action: 'RESTORE' });
      toast.success(`Đã khôi phục «${o.title}»`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể khôi phục mục');
    }
  };

  const handlePermanentDelete = async () => {
    if (!deleteTargetId) return;
    try {
      await deleteObjectMutation.mutateAsync(deleteTargetId);
      setDeleteTargetId(null);
      toast.success('Đã xoá vĩnh viễn mục');
    } catch {
      toast.error('Không thể xoá mục');
    }
  };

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
    try {
      await emptyTrashMutation.mutateAsync();
      setShowEmptyConfirm(false);
      toast.success('Đã dọn sạch Thùng rác');
    } catch {
      toast.error('Không thể dọn sạch Thùng rác');
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.titleArea}>
          <h1 className={styles.title}>
            <Trash2 size={24} style={{ color: 'var(--danger)' }} />
            Thùng rác
          </h1>
          <p className={styles.subtitle}>
            Mục và Không gian đã xoá nằm ở đây {TRASH_KEEP_DAYS} ngày rồi tự xoá hẳn. Khôi phục một mục là đưa nó về Không gian cũ; mục của Không gian đã xoá thì khôi phục cả Không gian.
          </p>
        </div>

        {!empty && (
          <Button
            variant="outline"
            style={{ color: 'var(--danger)', borderColor: 'var(--danger)' }}
            onClick={() => setShowEmptyConfirm(true)}
            disabled={emptyTrashMutation.isPending}
          >
            <Trash2 size={16} /> Dọn sạch Thùng rác
          </Button>
        )}
      </div>

      {trashedSpaces.length > 0 && (
        <section aria-label="Không gian đã xoá" className={styles.group}>
          <h2 className={styles.groupTitle}>Không gian đã xoá</h2>
          <div className={styles.list}>
            {trashedSpaces.map((sp) => (
              <div key={sp.id} className={styles.itemCard}>
                <div className={styles.itemLeft}>
                  <span aria-hidden>{sp.icon || '📁'}</span>
                  <div className={styles.itemInfo}>
                    <span className={styles.itemTitle}>{sp.name}</span>
                    <div className={styles.itemMeta}>
                      <span>{sp._count.spaceObjects} mục bên trong</span>
                      <span>xoá {when(sp.deletedAt)}</span>
                      <span className={styles.left}>{left(sp.deletedAt)}</span>
                    </div>
                  </div>
                </div>
                <div className={styles.itemActions}>
                  <Button size="sm" variant="outline" onClick={() => handleRestoreSpace(sp.id, sp.name)} disabled={restoreSpaceMut.isPending}>
                    <RotateCcw size={14} /> Khôi phục
                  </Button>
                  <Button size="sm" variant="outline" style={{ color: 'var(--danger)' }} onClick={() => setPurgeSpaceId(sp.id)}>
                    <Trash2 size={14} /> Xoá vĩnh viễn
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {isLoading ? (
        <div className={styles.list}>
          <Skeleton height="56px" />
          <Skeleton height="56px" />
          <Skeleton height="56px" />
        </div>
      ) : empty ? (
        <EmptyState icon={<Trash2 size={36} />} title="Thùng rác trống" description="Mục và Không gian bạn xoá sẽ nằm ở đây 30 ngày." />
      ) : (
        groups.map((g) => (
          <section key={g.key} aria-label={`Đã xoá trong ${g.name}`} className={styles.group}>
            <h2 className={styles.groupTitle}>
              <span aria-hidden>{g.icon}</span> {g.name} <span className={styles.groupCount}>· {g.items.length} mục đã xoá</span>
            </h2>
            <div className={styles.list}>
              {g.items.map((obj) => (
                <div key={obj.id} className={`${styles.itemCard} ${styles.clickable}`} onClick={() => setSelectedObjectId(obj.id)}>
                  <div className={styles.itemLeft}>
                    <span style={{ color: TYPE_CONFIG[obj.type].color }}>{TYPE_CONFIG[obj.type].icon}</span>
                    <div className={styles.itemInfo}>
                      <span className={styles.itemTitle}>{obj.title}</span>
                      <div className={styles.itemMeta}>
                        <span>{TYPE_CONFIG[obj.type].label}</span>
                        {obj.deletedAt && <span>xoá {when(obj.deletedAt)}</span>}
                        <span className={styles.left}>{left(obj.deletedAt)}</span>
                      </div>
                    </div>
                  </div>
                  <div className={styles.itemActions}>
                    <Button size="sm" variant="outline" onClick={(e) => handleRestore(e, obj)} title="Đưa về Không gian cũ">
                      <RotateCcw size={14} /> Khôi phục
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      style={{ color: 'var(--danger)' }}
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteTargetId(obj.id);
                      }}
                      title="Xoá vĩnh viễn"
                    >
                      <Trash2 size={14} /> Xoá
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))
      )}

      {/* Xoá hẳn thì không hoàn tác được nên vẫn hỏi lại */}
      <ConfirmDialog
        isOpen={showEmptyConfirm}
        title="Dọn sạch Thùng rác?"
        message="Mọi mục và Không gian trong Thùng rác sẽ bị xoá vĩnh viễn, không khôi phục được. Bạn có chắc chắn?"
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

      <ConfirmDialog
        isOpen={Boolean(deleteTargetId)}
        title="Xoá vĩnh viễn mục này?"
        message="Mục này sẽ bị xoá hoàn toàn khỏi hệ thống và không thể khôi phục. Bạn có chắc chắn?"
        confirmLabel="Xoá vĩnh viễn"
        cancelLabel="Hủy"
        variant="danger"
        onConfirm={handlePermanentDelete}
        onCancel={() => setDeleteTargetId(null)}
      />

      {selectedObjectId && (
        <ObjectDetailDrawer objectId={selectedObjectId} onClose={() => setSelectedObjectId(null)} onSelectObject={(id) => setSelectedObjectId(id)} />
      )}
    </div>
  );
}
