'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Check, Pencil, Plus, X } from 'lucide-react';
import type { StepItem } from '@/lib/steps';
import styles from './StepsCard.module.css';

const clean = (v: string) => v.replace(/\s+/g, ' ').trim();

/**
 * «Các bước» của một việc (QD-46, QD-50). Hai chế độ như Obsidian, đổi bằng nút ✎ ở đầu khối:
 * - Tick (mặc định): bấm vào đâu trên dòng cũng tick / bỏ tick.
 * - Sửa: mỗi dòng là ô gõ, có ↑ ↓ đổi thứ tự, × xoá; không tick được. «Xong» hoặc Esc thì về chế độ tick.
 * «＋ Thêm bước» có ở cả hai chế độ: mở một dòng mới để gõ, bấm ra ngoài là lưu (không cần Enter).
 * Lưu chung trong mô tả (dòng `- [ ] …`), không cần bảng riêng.
 */
export default function StepsCard({
  steps,
  onChange,
  readOnly = false,
  onFinish,
  header,
}: {
  steps: StepItem[];
  onChange: (next: StepItem[]) => void;
  readOnly?: boolean;
  /** Có thì khi xong mọi bước hiện gợi ý đánh dấu xong việc. */
  onFinish?: () => void;
  /** Tiêu đề và số «x/y bước», nút ✎ nằm bên phải. */
  header?: React.ReactNode;
}) {
  const [editing, setEditing] = useState(false);
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  /** null: không có dòng mới; chuỗi: đang gõ bước mới. */
  const [adding, setAdding] = useState<string | null>(null);
  const newRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (adding !== null && document.activeElement !== newRef.current) newRef.current?.focus();
  }, [adding]);

  const done = steps.filter((s) => s.done).length;
  const total = steps.length;
  const isEditing = editing && !readOnly;

  const clearDraft = (i: number) =>
    setDrafts((d) => {
      const n = { ...d };
      delete n[i];
      return n;
    });
  const commit = (i: number) => {
    if (!steps[i]) return;
    const v = clean(drafts[i] ?? steps[i].text);
    clearDraft(i);
    if (v === steps[i].text) return;
    onChange(v ? steps.map((s, j) => (j === i ? { ...s, text: v } : s)) : steps.filter((_, j) => j !== i));
  };
  const remove = (i: number) => {
    setDrafts({});
    onChange(steps.filter((_, j) => j !== i));
  };
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= steps.length) return;
    const next = [...steps];
    [next[i], next[j]] = [next[j], next[i]];
    setDrafts({});
    onChange(next);
  };
  const toggle = (i: number) => onChange(steps.map((x, j) => (j === i ? { ...x, done: !x.done } : x)));
  /** Lưu dòng mới (nếu có chữ); `again` thì mở tiếp một dòng mới. */
  const commitNew = (again: boolean) => {
    const v = clean(adding ?? '');
    if (v) onChange([...steps, { text: v, done: false }]);
    setAdding(again ? '' : null);
  };

  return (
    <div
      onKeyDown={(e) => {
        if (isEditing && e.key === 'Escape') {
          e.stopPropagation();
          setEditing(false);
        }
      }}
    >
      <div className={styles.header}>
        {header}
        {!readOnly && total > 0 && (
          <button
            type="button"
            className={`${styles.modeBtn} ${isEditing ? styles.modeBtnOn : ''}`}
            aria-label={isEditing ? 'Xong sửa các bước' : 'Sửa các bước'}
            aria-pressed={isEditing}
            title={isEditing ? 'Xong sửa, quay về tick' : 'Sửa, xoá, đổi thứ tự các bước'}
            onClick={() => setEditing((v) => !v)}
          >
            {isEditing ? <Check size={14} /> : <Pencil size={14} />}
            {isEditing ? 'Xong' : 'Sửa'}
          </button>
        )}
      </div>
      <div className={`${styles.card} ${isEditing ? styles.cardEditing : ''}`}>
        {total > 0 && (
          <div className={styles.track} aria-hidden="true">
            <div className={`${styles.fill} ${done === total ? styles.fillDone : ''}`} style={{ width: `${Math.round((done / total) * 100)}%` }} />
          </div>
        )}
        {total > 0 && (
          <ul className={styles.list}>
            {steps.map((s, i) =>
              isEditing ? (
                <li key={i} className={styles.editRow}>
                  <input
                    className={styles.editText}
                    value={drafts[i] ?? s.text}
                    maxLength={300}
                    aria-label={`Sửa bước ${s.text}`}
                    onChange={(e) => setDrafts((d) => ({ ...d, [i]: e.target.value }))}
                    onBlur={() => commit(i)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                        e.preventDefault();
                        (e.target as HTMLInputElement).blur();
                      }
                    }}
                  />
                  <button type="button" className={styles.iconBtn} aria-label={`Đưa bước «${s.text}» lên`} disabled={i === 0} onClick={() => move(i, -1)}>
                    <ArrowUp size={14} />
                  </button>
                  <button type="button" className={styles.iconBtn} aria-label={`Đưa bước «${s.text}» xuống`} disabled={i === total - 1} onClick={() => move(i, 1)}>
                    <ArrowDown size={14} />
                  </button>
                  <button type="button" className={`${styles.iconBtn} ${styles.removeBtn}`} aria-label={`Xoá bước «${s.text}»`} onClick={() => remove(i)}>
                    <X size={15} />
                  </button>
                </li>
              ) : (
                <li key={i}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={s.done}
                    aria-label={s.text}
                    className={`${styles.row} ${s.done ? styles.rowDone : ''}`}
                    disabled={readOnly}
                    onClick={() => toggle(i)}
                  >
                    <span className={`${styles.box} ${s.done ? styles.boxOn : ''}`} aria-hidden="true">
                      {s.done && <Check size={13} strokeWidth={3} />}
                    </span>
                    <span className={styles.text}>{s.text}</span>
                  </button>
                </li>
              ),
            )}
          </ul>
        )}
        {adding !== null && (
          <div className={styles.newRow}>
            <span className={styles.box} aria-hidden="true" />
            <input
              ref={newRef}
              className={styles.editText}
              value={adding}
              maxLength={300}
              placeholder="Gõ tên bước…"
              aria-label="Bước mới"
              onChange={(e) => setAdding(e.target.value)}
              onBlur={() => commitNew(false)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  commitNew(true);
                } else if (e.key === 'Escape') {
                  e.stopPropagation();
                  setAdding(null);
                }
              }}
            />
          </div>
        )}
        {!readOnly && (
          <button
            type="button"
            className={styles.addBtn}
            // giữ focus ở dòng đang gõ để bấm nút là lưu dòng đó rồi mở dòng mới
            onMouseDown={(e) => adding !== null && e.preventDefault()}
            onClick={() => (adding !== null ? commitNew(true) : setAdding(''))}
          >
            <Plus size={15} aria-hidden="true" />
            Thêm bước
          </button>
        )}
        {onFinish && !isEditing && total > 0 && done === total && (
          <div className={styles.finish}>
            Đã xong mọi bước ·{' '}
            <button type="button" className={styles.finishBtn} onClick={onFinish}>
              Đánh dấu xong việc
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
