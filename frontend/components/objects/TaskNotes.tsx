'use client';

import React, { useMemo, useState } from 'react';
import { FileText, Plus, Waypoints, X } from 'lucide-react';
import { useCreateObject, useObjects } from '@/hooks/useObjects';
import { useCreateRelation, useDeleteRelation, useObjectRelations } from '@/hooks/useRelations';
import { useToast } from '@/components/ui/Toast';
import LinkPicker, { type PickItem } from '@/components/knowledge/LinkPicker';
import type { RelatedObjectSummary } from '@/lib/relations-api';
import styles from './TaskNotes.module.css';

const LINK_TYPES = new Set(['RELATES_TO', 'REFERENCES']);
const time = (iso?: string | null) => (iso ? new Date(iso).getTime() : 0);

/**
 * Mục «Ghi chú» trong khung chi tiết việc (QD-56), sự kiện (QD-63) và trang bộ thẻ (QD-66): các ghi chú đã nối (bấm để mở trang ghi chú, × để bỏ nối).
 * «＋ Ghi chú» mở ngay danh sách ghi chú của Không gian (gần đây trước, gõ để lọc nếu cần), hoặc «＋ Ghi chú mới»
 * (tên mặc định là tên việc / sự kiện, vd «Họp nhóm» → biên bản) rồi mở trang viết. Liên kết hai chiều: trang ghi chú cũng thấy.
 */
export default function TaskNotes({
  taskId,
  taskTitle,
  itemType = 'TASK',
  spaceId,
  readOnly = false,
  onOpenNote,
  onOpenMap,
}: {
  taskId: string;
  taskTitle: string;
  /** Mục đang mở: việc, sự kiện hay bộ thẻ (đổi chữ trên nút, danh sách chọn). */
  itemType?: 'TASK' | 'EVENT' | 'DECK';
  spaceId?: string;
  readOnly?: boolean;
  onOpenNote: (id: string) => void | Promise<void>;
  /** «Nối trên bản đồ»: mở khu Bản đồ với việc này đang chọn, mở sẵn «＋ Nối với…» (QD-58, QD-65). */
  onOpenMap?: () => void | Promise<void>;
}) {
  const { data: rel } = useObjectRelations(taskId);
  const { data: notes = [] } = useObjects({ type: 'NOTE', spaceId });
  const createRel = useCreateRelation();
  const removeRel = useDeleteRelation();
  const createObject = useCreateObject();
  const toast = useToast();
  const [open, setOpen] = useState(false);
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

  const groups = useMemo(() => {
    const linked = new Set(links.map((l) => l.item.id));
    const items: PickItem[] = notes
      .filter((n) => !linked.has(n.id))
      .sort((a, b) => time(b.updatedAt) - time(a.updatedAt))
      .slice(0, 60)
      .map((n) => ({ id: n.id, title: n.title }));
    return [{ label: 'Ghi chú trong Không gian', items }];
  }, [notes, links]);

  const fail = (e: unknown, msg: string) => toast.error(e instanceof Error ? e.message : msg);

  const newNote = async (q: string) => {
    setOpen(false);
    try {
      const n = await createObject.mutateAsync({ type: 'NOTE', title: q || taskTitle.trim() || 'Ghi chú chưa đặt tên', spaceId });
      await createRel.mutateAsync({ fromObjectId: taskId, toObjectId: n.id, relationType: 'RELATES_TO' });
      await onOpenNote(n.id);
    } catch (e) {
      fail(e, 'Không tạo được ghi chú');
    }
  };

  return (
    <div className={styles.wrap}>
      <div className={styles.row}>
        {links.map(({ relId, item }) => (
          <span key={relId} className={styles.chip}>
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
        {!readOnly && (
          <button type="button" className={styles.add} aria-label={`Nối ghi chú với ${noun}`} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
            <Plus size={14} aria-hidden="true" />
            Ghi chú
          </button>
        )}
        {!readOnly && onOpenMap && (
          <button type="button" className={styles.mapLink} title={`Nối ${noun} này với nhiều ghi chú trên bản đồ`} onClick={() => void onOpenMap()}>
            <Waypoints size={13} aria-hidden="true" />
            Nối trên bản đồ
          </button>
        )}
      </div>
      {open && (
        <LinkPicker
          className={styles.picker}
          label={`Chọn ghi chú để nối với ${noun}`}
          groups={groups}
          onClose={() => setOpen(false)}
          onPick={(it) => {
            setOpen(false);
            createRel.mutate({ fromObjectId: taskId, toObjectId: it.id, relationType: 'RELATES_TO' }, { onError: (e) => fail(e, 'Không nối được') });
          }}
          create={{ label: (q) => (q ? `＋ Ghi chú mới «${q}»` : '＋ Ghi chú mới'), onCreate: (q) => void newNote(q) }}
        />
      )}
    </div>
  );
}
