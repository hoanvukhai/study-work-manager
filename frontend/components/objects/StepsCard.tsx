'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import type { StepItem } from '@/lib/steps';
import styles from './StepsCard.module.css';

const clean = (v: string) => v.replace(/\s+/g, ' ').trim();

/**
 * «Các bước» của một việc (QD-46): thanh tiến độ, mỗi bước một hàng (ô tick tròn, sửa chữ ngay trên dòng,
 * × hiện khi rê chuột), nút «＋ Thêm bước» mở một dòng mới để gõ (bấm ra ngoài là lưu, không cần Enter). Lưu chung trong mô tả (dòng `- [ ] …`), không cần bảng riêng.
 */
export default function StepsCard({
  steps,
  onChange,
  readOnly = false,
  onFinish,
}: {
  steps: StepItem[];
  onChange: (next: StepItem[]) => void;
  readOnly?: boolean;
  /** Có thì khi xong mọi bước hiện gợi ý đánh dấu xong việc. */
  onFinish?: () => void;
}) {
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  /** null: không có dòng mới; chuỗi: đang gõ bước mới. */
  const [adding, setAdding] = useState<string | null>(null);
  const newRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (adding !== null && document.activeElement !== newRef.current) newRef.current?.focus();
  }, [adding]);
  const done = steps.filter((s) => s.done).length;
  const total = steps.length;

  const clearDraft = (i: number) =>
    setDrafts((d) => {
      const n = { ...d };
      delete n[i];
      return n;
    });
  const commit = (i: number) => {
    const v = clean(drafts[i] ?? steps[i].text);
    clearDraft(i);
    if (v === steps[i].text) return;
    onChange(v ? steps.map((s, j) => (j === i ? { ...s, text: v } : s)) : steps.filter((_, j) => j !== i));
  };
  const remove = (i: number) => {
    setDrafts({});
    onChange(steps.filter((_, j) => j !== i));
  };
  /** Lưu dòng mới (nếu có chữ); `again` thì mở tiếp một dòng mới. */
  const commitNew = (again: boolean) => {
    const v = clean(adding ?? '');
    if (v) onChange([...steps, { text: v, done: false }]);
    setAdding(again ? '' : null);
  };

  return (
    <div className={styles.card}>
      {total > 0 && (
        <div className={styles.track} aria-hidden="true">
          <div className={`${styles.fill} ${done === total ? styles.fillDone : ''}`} style={{ width: `${Math.round((done / total) * 100)}%` }} />
        </div>
      )}
      {total > 0 && (
        <ul className={styles.list}>
          {steps.map((s, i) => (
            <li key={i} className={`${styles.row} ${s.done ? styles.rowDone : ''}`}>
              <button
                type="button"
                role="checkbox"
                aria-checked={s.done}
                aria-label={s.text}
                className={`${styles.box} ${s.done ? styles.boxOn : ''}`}
                disabled={readOnly}
                onClick={() => onChange(steps.map((x, j) => (j === i ? { ...x, done: !x.done } : x)))}
              >
                {s.done && <Check size={11} strokeWidth={3} />}
              </button>
              <input
                className={styles.text}
                value={drafts[i] ?? s.text}
                readOnly={readOnly}
                maxLength={300}
                aria-label={`Sửa bước ${s.text}`}
                onChange={(e) => setDrafts((d) => ({ ...d, [i]: e.target.value }))}
                onBlur={() => commit(i)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    (e.target as HTMLInputElement).blur();
                  } else if (e.key === 'Escape') {
                    e.stopPropagation();
                    clearDraft(i);
                    (e.target as HTMLInputElement).blur();
                  }
                }}
              />
              {!readOnly && (
                <button type="button" className={styles.remove} aria-label={`Xoá bước «${s.text}»`} title="Xoá bước" onClick={() => remove(i)}>
                  <X size={14} />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {adding !== null && (
        <div className={`${styles.row} ${styles.newRow}`}>
          <span className={styles.box} aria-hidden="true" />
          <input
            ref={newRef}
            className={styles.text}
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
      {onFinish && total > 0 && done === total && (
        <div className={styles.finish}>
          Đã xong mọi bước ·{' '}
          <button type="button" className={styles.finishBtn} onClick={onFinish}>
            Đánh dấu xong việc
          </button>
        </div>
      )}
    </div>
  );
}
