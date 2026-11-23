'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import styles from './LinkPicker.module.css';

export interface PickItem {
  id: string;
  title: string;
  /** Chữ mờ bên phải (vd hạn, «Xong»). */
  hint?: string;
}

export interface PickGroup {
  label: string;
  items: PickItem[];
}

/** Bỏ dấu, chữ thường: lọc «chuong 2» vẫn ra «Chương 2». Ô tìm của Bản đồ dùng chung (QD-65). */
export const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

/**
 * Danh sách chọn để nối (QD-54, QD-56): hiện ngay các mục theo nhóm (vd Việc · Ghi chú), sửa gần đây trước, không phải
 * gõ để tìm; gõ chỉ để lọc (không dấu cũng được). Dòng cuối «＋ … mới» tạo mục mới và nối luôn.
 * Enter chọn mục đầu (không có mục nào thì tạo mới), Esc hoặc bấm ra ngoài thì đóng.
 */
export default function LinkPicker({
  label,
  groups,
  onPick,
  onClose,
  create,
  className,
}: {
  label: string;
  groups: PickGroup[];
  onPick: (item: PickItem) => void;
  onClose: () => void;
  /** Tạo mục mới; `needsText`: phải gõ tên vào ô lọc trước. */
  create?: { label: (q: string) => string; needsText?: boolean; onCreate: (q: string) => void };
  className?: string;
}) {
  const [q, setQ] = useState('');
  const boxRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Bấm ra ngoài thì đóng (bỏ chọn ô lọc trước khi danh sách được gỡ)
  useEffect(() => {
    const outside = (e: MouseEvent) => {
      if (boxRef.current?.contains(e.target as Node)) return;
      const el = document.activeElement;
      if (el instanceof HTMLElement && boxRef.current?.contains(el)) el.blur();
      onCloseRef.current();
    };
    document.addEventListener('mousedown', outside);
    return () => document.removeEventListener('mousedown', outside);
  }, []);

  const shown = useMemo(() => {
    const needle = fold(q.trim());
    return groups
      .map((g) => ({ ...g, items: needle ? g.items.filter((it) => fold(it.title).includes(needle)) : g.items }))
      .filter((g) => g.items.length > 0);
  }, [groups, q]);
  const first = shown[0]?.items[0];
  const text = q.trim();
  const canCreate = !!create && (!create.needsText || !!text);

  const pick = (it: PickItem) => onPick(it);
  const make = () => {
    if (create && canCreate) create.onCreate(text);
  };

  return (
    <div className={`${styles.panel} ${className ?? ''}`} ref={boxRef} role="dialog" aria-label={label}>
      <input
        className={styles.filter}
        autoFocus
        value={q}
        placeholder={create?.needsText ? 'Lọc, hoặc gõ tên để tạo mới…' : 'Lọc theo tên…'}
        aria-label="Lọc"
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            e.currentTarget.blur(); // bỏ chọn trước khi danh sách được gỡ
            onClose();
          } else if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
            e.preventDefault();
            e.currentTarget.blur();
            if (first) pick(first);
            else make();
          }
        }}
      />
      <div className={styles.scroll}>
        {shown.length === 0 && <p className={styles.none}>{text ? 'Không có mục phù hợp' : 'Chưa có mục nào để nối'}</p>}
        {shown.map((g) => (
          <div key={g.label}>
            <div className={styles.group}>{g.label}</div>
            <ul className={styles.list} role="listbox" aria-label={g.label}>
              {g.items.map((it) => (
                <li key={it.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={false}
                    className={styles.option}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      pick(it);
                    }}
                  >
                    <span className={styles.optTitle}>{it.title}</span>
                    {it.hint && <span className={styles.hint}>{it.hint}</span>}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      {create && (
        <button type="button" className={styles.create} disabled={!canCreate} onClick={make}>
          {create.label(text)}
        </button>
      )}
    </div>
  );
}
