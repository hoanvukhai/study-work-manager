'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link2, Plus, X } from 'lucide-react';
import { useObjects } from '@/hooks/useObjects';
import { useCreateRelation, useDeleteRelation, useObjectRelations } from '@/hooks/useRelations';
import { useToast } from '@/components/ui/Toast';
import type { RelatedObjectSummary } from '@/lib/relations-api';
import styles from './NoteLinks.module.css';

/** Liên kết người dùng tự đặt giữa hai ghi chú. */
const LINK_TYPES = new Set(['RELATES_TO', 'REFERENCES']);

/**
 * Dòng «Liên kết» trên trang ghi chú (QD-54), như Obsidian nhưng không gõ ký hiệu: các ghi chú đã nối hiện thành
 * chip (bấm để mở, × để bỏ); «＋» mở ngay danh sách ghi chú của Không gian (sửa gần đây trước, gõ để lọc nếu cần).
 * Liên kết hai chiều: ghi chú bên kia cũng thấy. Bản đồ của khu Ghi chú vẽ các liên kết này.
 */
export default function NoteLinks({ noteId, spaceId, onOpen }: { noteId: string; spaceId?: string; onOpen: (id: string) => void }) {
  const { data: rel } = useObjectRelations(noteId);
  const { data: notes = [] } = useObjects({ type: 'NOTE', spaceId });
  const create = useCreateRelation();
  const remove = useDeleteRelation();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const wrapRef = useRef<HTMLDivElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);

  const links = useMemo(() => {
    const list: { relId: string; note: RelatedObjectSummary }[] = [];
    const seen = new Set<string>();
    for (const r of rel?.outgoing ?? []) {
      if (LINK_TYPES.has(r.relationType) && r.toObject?.type === 'NOTE' && !seen.has(r.toObjectId)) {
        seen.add(r.toObjectId);
        list.push({ relId: r.id, note: r.toObject });
      }
    }
    for (const r of rel?.incoming ?? []) {
      if (LINK_TYPES.has(r.relationType) && r.fromObject?.type === 'NOTE' && !seen.has(r.fromObjectId)) {
        seen.add(r.fromObjectId);
        list.push({ relId: r.id, note: r.fromObject });
      }
    }
    return list;
  }, [rel]);

  const candidates = useMemo(() => {
    const linked = new Set(links.map((l) => l.note.id));
    const needle = q.trim().toLowerCase();
    return notes
      .filter((n) => n.id !== noteId && !linked.has(n.id) && (!needle || n.title.toLowerCase().includes(needle)))
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 50);
  }, [notes, links, noteId, q]);

  // Bấm ra ngoài thì đóng danh sách
  useEffect(() => {
    if (!open) return;
    const outside = (e: MouseEvent) => {
      if (wrapRef.current?.contains(e.target as Node)) return;
      const el = document.activeElement;
      if (el instanceof HTMLElement && wrapRef.current?.contains(el)) el.blur(); // bỏ chọn ô lọc trước khi gỡ
      setOpen(false);
      setQ('');
    };
    document.addEventListener('mousedown', outside);
    return () => document.removeEventListener('mousedown', outside);
  }, [open]);

  const close = () => {
    addRef.current?.focus(); // bỏ chọn ô lọc trước khi danh sách được gỡ
    setOpen(false);
    setQ('');
  };

  const add = (target: { id: string; title: string }) => {
    close();
    create.mutate(
      { fromObjectId: noteId, toObjectId: target.id, relationType: 'RELATES_TO' },
      { onError: (e) => toast.error(e instanceof Error ? e.message : 'Không liên kết được') },
    );
  };

  return (
    <div className={styles.row} role="group" aria-label="Liên kết">
      <span className={styles.label}>
        <Link2 size={14} aria-hidden="true" />
        Liên kết
      </span>
      {links.map((l) => (
        <span key={l.relId} className={styles.chip}>
          <button type="button" className={styles.chipOpen} onClick={() => onOpen(l.note.id)} title="Mở ghi chú">
            {l.note.title}
          </button>
          <button
            type="button"
            className={styles.chipRemove}
            aria-label={`Bỏ liên kết với «${l.note.title}»`}
            title="Bỏ liên kết"
            onClick={() => remove.mutate(l.relId, { onError: (e) => toast.error(e instanceof Error ? e.message : 'Không bỏ được liên kết') })}
          >
            <X size={12} />
          </button>
        </span>
      ))}
      <div className={styles.addWrap} ref={wrapRef}>
        <button
          ref={addRef}
          type="button"
          className={styles.add}
          aria-label="Thêm liên kết"
          aria-expanded={open}
          onClick={() => (open ? close() : setOpen(true))}
        >
          <Plus size={14} aria-hidden="true" />
          {links.length === 0 && 'Thêm liên kết'}
        </button>
        {open && (
          <div className={styles.picker} role="dialog" aria-label="Chọn ghi chú để liên kết">
            <input
              className={styles.filter}
              autoFocus
              value={q}
              placeholder="Lọc theo tên…"
              aria-label="Lọc ghi chú"
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.stopPropagation();
                  close();
                } else if (e.key === 'Enter' && !e.nativeEvent.isComposing && candidates[0]) {
                  e.preventDefault();
                  add(candidates[0]);
                }
              }}
            />
            <ul className={styles.list} role="listbox" aria-label="Ghi chú">
              {candidates.length === 0 ? (
                <li className={styles.none}>{q.trim() ? 'Không có ghi chú phù hợp' : 'Chưa có ghi chú nào khác để liên kết'}</li>
              ) : (
                candidates.map((n) => (
                  <li key={n.id}>
                    <button type="button" role="option" aria-selected={false} className={styles.option} onClick={() => add(n)}>
                      {n.title}
                    </button>
                  </li>
                ))
              )}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
