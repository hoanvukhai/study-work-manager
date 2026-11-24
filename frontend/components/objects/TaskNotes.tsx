'use client';

import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, FileText, Plus, Waypoints, X } from 'lucide-react';
import { useObject } from '@/hooks/useObjects';
import MarkdownView from '@/components/knowledge/MarkdownView';
import { useDeleteRelation, useObjectRelations } from '@/hooks/useRelations';
import { useToast } from '@/components/ui/Toast';
import type { RelatedObjectSummary } from '@/lib/relations-api';
import styles from './TaskNotes.module.css';

const LINK_TYPES = new Set(['RELATES_TO', 'REFERENCES']);

/** Nội dung một ghi chú đọc ngay dưới chip (G-2), chỉ xem; sửa thì «Mở ghi chú». */
function NotePreview({ id, onOpen }: { id: string; onOpen: () => void }) {
  const { data, isLoading } = useObject(id);
  return (
    <div className={styles.preview} role="region" aria-label={`Nội dung «${data?.title ?? ''}»`}>
      {isLoading ? (
        <span className={styles.empty}>Đang tải…</span>
      ) : (
        <MarkdownView text={data?.body ?? ''} emptyText="(Ghi chú chưa có nội dung)" compact />
      )}
      <button type="button" className={styles.previewOpen} onClick={onOpen}>
        Mở ghi chú để sửa →
      </button>
    </div>
  );
}

/**
 * Mục «Ghi chú» trong khung chi tiết việc (QD-56), sự kiện (QD-63) và trang bộ thẻ (QD-66): các ghi chú đã nối (bấm để mở trang ghi chú, × để bỏ nối).
 * Từ QD-78 chỉ có hai lối thêm, đều đi sang chỗ làm việc đó:
 * - «＋ Ghi chú mới»: mở trang viết ghi chú trống, nối sẵn với mục này (ghi chú chỉ được tạo khi gõ chữ đầu tiên);
 * - «Nối trên bản đồ»: mở khu Bản đồ ở chế độ nối, bấm các ghi chú để nối hoặc bỏ nối.
 * Liên kết hai chiều: trang ghi chú cũng thấy.
 */
export default function TaskNotes({
  taskId,
  itemType = 'TASK',
  readOnly = false,
  onOpenNote,
  onNewNote,
  onOpenMap,
  onViewAll,
}: {
  taskId: string;
  /** Mục đang mở: việc, sự kiện hay bộ thẻ (đổi chữ trên nút). */
  itemType?: 'TASK' | 'EVENT' | 'DECK';
  readOnly?: boolean;
  onOpenNote: (id: string) => void | Promise<void>;
  /** «＋ Ghi chú mới»: sang trang viết ghi chú, nối sẵn với mục này. */
  onNewNote?: () => void | Promise<void>;
  /** «Nối trên bản đồ»: mở khu Bản đồ ở chế độ nối với mục này. Không truyền thì không hiện nút. */
  onOpenMap?: () => void | Promise<void>;
  /** «Xem tất cả»: mở trang Ghi chú đã lọc theo mục này (G-1). Chỉ hiện khi đã có ghi chú nối. */
  onViewAll?: () => void | Promise<void>;
}) {
  const { data: rel } = useObjectRelations(taskId);
  const removeRel = useDeleteRelation();
  const toast = useToast();
  const [openId, setOpenId] = useState<string | null>(null);
  const noun = itemType === 'EVENT' ? 'sự kiện' : itemType === 'DECK' ? 'bộ thẻ' : 'việc';

  const links = useMemo(() => {
    const out: { relId: string; item: RelatedObjectSummary }[] = [];
    const seen = new Set<string>();
    const add = (relId: string, item?: RelatedObjectSummary) => {
      if (!item || item.type !== 'NOTE' || seen.has(item.id)) return;
      seen.add(item.id);
      out.push({ relId, item });
    };
    for (const r of rel?.outgoing ?? []) if (LINK_TYPES.has(r.relationType)) add(r.id, r.toObject);
    for (const r of rel?.incoming ?? []) if (LINK_TYPES.has(r.relationType)) add(r.id, r.fromObject);
    return out;
  }, [rel]);

  const fail = (e: unknown, msg: string) => toast.error(e instanceof Error ? e.message : msg);

  return (
    <div className={styles.wrap}>
      <div className={styles.row}>
        {links.map(({ relId, item }) => (
          <span key={relId} className={styles.chip}>
            <button
              type="button"
              className={styles.expand}
              aria-expanded={openId === item.id}
              aria-label={openId === item.id ? 'Thu gọn ghi chú' : 'Đọc ghi chú tại đây'}
              title={openId === item.id ? 'Thu gọn' : 'Đọc ngay tại đây'}
              onClick={() => setOpenId((cur) => (cur === item.id ? null : item.id))}
            >
              {openId === item.id ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
            </button>
            <FileText size={13} aria-hidden="true" className={styles.icon} />
            <button type="button" className={styles.open} onClick={() => void onOpenNote(item.id)} title="Mở ghi chú">
              {item.title}
            </button>
            {!readOnly && (
              <button
                type="button"
                className={styles.remove}
                aria-label={`Bỏ liên kết với «${item.title}»`}
                title="Bỏ liên kết"
                onClick={() => removeRel.mutate(relId, { onError: (e) => fail(e, 'Không bỏ được liên kết') })}
              >
                <X size={12} />
              </button>
            )}
          </span>
        ))}
        {links.length === 0 && readOnly && <span className={styles.empty}>Chưa có ghi chú</span>}
        {links.length > 0 && onViewAll && (
          <button type="button" className={styles.mapLink} title={`Xem các ghi chú của ${noun} này trong khu Ghi chú`} onClick={() => void onViewAll()}>
            Xem tất cả
          </button>
        )}
        {!readOnly && onNewNote && (
          <button type="button" className={styles.add} title={`Viết ghi chú mới cho ${noun} này`} onClick={() => void onNewNote()}>
            <Plus size={14} aria-hidden="true" />
            Ghi chú mới
          </button>
        )}
        {!readOnly && onOpenMap && (
          <button type="button" className={styles.mapLink} title={`Nối ${noun} này với các ghi chú có sẵn trên bản đồ`} onClick={() => void onOpenMap()}>
            <Waypoints size={13} aria-hidden="true" />
            Nối trên bản đồ
          </button>
        )}
      </div>
      {openId && links.some((l) => l.item.id === openId) && <NotePreview id={openId} onOpen={() => void onOpenNote(openId)} />}
    </div>
  );
}
