'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Check, Plus, X } from 'lucide-react';
import type { StepItem } from '@/lib/steps';
import styles from './StepsCard.module.css';

const clean = (v: string) => v.replace(/\s+/g, ' ').trim();

/**
 * «Các bước» của một việc — thiết kế một chế độ trực tiếp (không cần nút gạt Đánh dấu / Sửa):
 * - Bấm vòng tròn bên trái = tick / bỏ tick bước.
 * - Bấm vào chữ của bước = sửa trực tiếp ngay tại chỗ (Enter hoặc bấm ra ngoài để lưu, Esc huỷ chữ vừa gõ).
 * - Các nút ↑ ↓ × bên phải dùng để đổi thứ tự hoặc xoá bước.
 * - «＋ Thêm bước» ở cuối khối mở dòng mới, bấm ra ngoài hoặc Enter đều lưu.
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
  /** Tiêu đề và số «x/y bước». */
  header?: React.ReactNode;
}) {
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  /** null: không có dòng mới; chuỗi: đang gõ bước mới. */
  const [adding, setAdding] = useState<string | null>(null);
  const newRef = useRef<HTMLInputElement>(null);
  /** Esc ở dòng mới: bỏ chữ đang gõ thay vì lưu khi ô mất chọn. */
  const discardNew = useRef(false);

  const done = steps.filter((s) => s.done).length;
  const total = steps.length;

  useEffect(() => {
    if (adding !== null && document.activeElement !== newRef.current) newRef.current?.focus();
  }, [adding]);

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
    <div>
      {header && <div className={styles.header}>{header}</div>}
      <div className={styles.card}>
        {total > 0 && (
          <div className={styles.track} aria-hidden="true">
            <div className={`${styles.fill} ${done === total ? styles.fillDone : ''}`} style={{ width: `${Math.round((done / total) * 100)}%` }} />
          </div>
        )}

        {total > 0 && (
          <ul className={styles.list}>
            {steps.map((s, i) => (
              <li key={i} className={styles.item}>
                <div className={styles.row}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={s.done}
                    aria-label={s.text}
                    className={`${styles.box} ${styles.boxBtn} ${s.done ? styles.boxOn : ''}`}
                    disabled={readOnly}
                    onClick={() => toggle(i)}
                  >
                    {s.done && <Check size={13} strokeWidth={3} />}
                  </button>

                  {readOnly ? (
                    <span className={`${styles.text} ${s.done ? styles.textDone : ''}`}>{s.text}</span>
                  ) : (
                    <input
                      className={`${styles.text} ${styles.inlineInput} ${s.done ? styles.textDone : ''}`}
                      value={drafts[i] ?? s.text}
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
                  )}

                  {!readOnly && (
                    <span className={styles.rowActions}>
                      <button
                        type="button"
                        className={styles.icon}
                        aria-label={`Đưa bước «${s.text}» lên`}
                        title="Đưa lên"
                        disabled={i === 0}
                        onClick={() => move(i, -1)}
                      >
                        <ArrowUp size={14} />
                      </button>
                      <button
                        type="button"
                        className={styles.icon}
                        aria-label={`Đưa bước «${s.text}» xuống`}
                        title="Đưa xuống"
                        disabled={i === total - 1}
                        onClick={() => move(i, 1)}
                      >
                        <ArrowDown size={14} />
                      </button>
                      <button
                        type="button"
                        className={`${styles.icon} ${styles.iconDanger}`}
                        aria-label={`Xoá bước «${s.text}»`}
                        title="Xoá bước"
                        onClick={() => remove(i)}
                      >
                        <X size={15} />
                      </button>
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}

        {adding !== null && (
          <div className={`${styles.row} ${styles.newRow}`}>
            <span className={styles.box} aria-hidden="true" />
            <input
              ref={newRef}
              className={`${styles.text} ${styles.inlineInput}`}
              value={adding}
              maxLength={300}
              placeholder="Gõ tên bước…"
              aria-label="Bước mới"
              onChange={(e) => setAdding(e.target.value)}
              onBlur={() => {
                if (discardNew.current) {
                  discardNew.current = false;
                  setAdding(null);
                } else commitNew(false);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  commitNew(true);
                } else if (e.key === 'Escape') {
                  e.stopPropagation();
                  discardNew.current = true;
                  (e.target as HTMLInputElement).blur();
                }
              }}
            />
          </div>
        )}

        {!readOnly && (
          <button
            type="button"
            className={`${styles.row} ${styles.addRow}`}
            onMouseDown={(e) => adding !== null && e.preventDefault()}
            onClick={() => (adding !== null ? commitNew(true) : setAdding(''))}
          >
            <span className={styles.addIcon} aria-hidden="true">
              <Plus size={16} />
            </span>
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
    </div>
  );
}
