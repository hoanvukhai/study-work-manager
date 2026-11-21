'use client';

import React from 'react';
import { Archive as ArchiveIcon, Folder, RotateCcw } from 'lucide-react';
import styles from './Archive.module.css';
import { useSpaces, useUpdateSpace } from '@/hooks/useSpaces';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';

/**
 * Lưu trữ: chỉ còn Không gian đã lưu trữ (bỏ Lưu trữ từng mục 22/11, plan/12 «Xoá, hoàn tác và chia sẻ»).
 * Lưu trữ là ẩn khỏi menu và danh sách nhưng giữ nguyên mọi thứ; khôi phục để dùng tiếp.
 */
export default function ArchivePage() {
  const { data: allSpaces = [], isLoading } = useSpaces(true);
  const archivedSpaces = allSpaces.filter((s) => s.archivedAt != null);
  const updateSpace = useUpdateSpace();
  const toast = useToast();

  const restore = async (id: string, name: string) => {
    try {
      await updateSpace.mutateAsync({ id, payload: { isArchived: false } });
      toast.success(`Đã khôi phục Không gian «${name}»`);
    } catch {
      toast.error('Không thể khôi phục Không gian');
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.titleArea}>
          <h1 className={styles.title}>
            <ArchiveIcon size={24} style={{ color: 'var(--warning)' }} />
            Lưu trữ
          </h1>
          <p className={styles.subtitle}>Không gian đã xong việc hoặc tạm gác: ẩn khỏi menu và danh sách, mọi thứ bên trong giữ nguyên. Khôi phục để dùng tiếp.</p>
        </div>
      </div>

      {isLoading ? (
        <div className={styles.list}>
          <Skeleton height="56px" />
          <Skeleton height="56px" />
        </div>
      ) : archivedSpaces.length === 0 ? (
        <EmptyState
          icon={<Folder size={36} />}
          title="Chưa có Không gian nào được lưu trữ"
          description="Lưu trữ một Không gian ở Cài đặt Không gian → Lưu trữ & xoá."
        />
      ) : (
        <div className={styles.list} role="list" aria-label="Không gian đã lưu trữ">
          {archivedSpaces.map((space) => (
            <div key={space.id} className={styles.itemCard} role="listitem">
              <div className={styles.itemLeft}>
                <span style={{ fontSize: 20 }}>{space.icon || '📁'}</span>
                <div className={styles.itemInfo}>
                  <span className={styles.itemTitle}>{space.name}</span>
                  <div className={styles.itemMeta}>
                    <span>{space._count?.spaceObjects ?? 0} mục</span>
                    {space.archivedAt && <span>Lưu trữ ngày {new Date(space.archivedAt).toLocaleDateString('vi-VN')}</span>}
                  </div>
                </div>
              </div>
              <div className={styles.itemActions}>
                <Button size="sm" variant="outline" onClick={() => restore(space.id, space.name)} disabled={updateSpace.isPending}>
                  <RotateCcw size={14} /> Khôi phục Không gian
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
