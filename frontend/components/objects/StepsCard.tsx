'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Check, ListChecks, Pencil, Plus, X } from 'lucide-react';
import type { StepItem } from '@/lib/steps';
import styles from './StepsCard.module.css';

const clean = (v: string) => v.replace(/\s+/g, ' ').trim();

/**
 * «Các bước» của một việc (QD-46, QD-50). Hai chế độ như Obsidian, đổi bằng nút gạt ☑ | ✎ ở đầu khối:
 * - Đánh dấu (mặc định): bấm vào đâu trên dòng cũng tick / bỏ tick.
 * - Sửa: chữ sửa ngay tại chỗ, ↑ ↓ đổi thứ tự, × xoá; không tick được. Esc về chế độ đánh dấu.
 * Hai chế độ giữ cùng một dạng dòng (vòng tròn · chữ · nút), không nhảy khối.
 * «＋ Thêm bước» có ở cả hai chế độ: mở một dòng mới để gõ, bấm ra ngoài là lưu (không cần Enter).
 * Lưu chung trong mô tả (dòng `- [ ] …`), không cần bảng riêng.
 *
 * Ô gõ đang được chọn thì luôn bỏ chọn trước rồi mới gỡ khỏi trang (Esc): gỡ một ô đang được chọn làm
 * trình duyệt bắn «blur» giữa lúc gỡ, các tiện ích bám vào ô gõ (Grammarly, trình quản lý mật khẩu…) dễ lỗi `removeChild`.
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
  /** Tiêu đề và số «x/y bước»; nút gạt chế độ nằm bên phải. */
  header?: React.ReactNode;
}) {
  const [editing, setEditing] = useState(false);
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  /** null: không có dòng mới; chuỗi: đang gõ bước mới. */
  const [adding, setAdding] = useState<string | null>(null);
  const newRef = useRef<HTMLInputElement>(null);
  /** Esc ở dòng mới: bỏ chữ đang gõ thay vì lưu khi ô mất chọn. */
  const discardNew = useRef(false);

  const done = steps.filter((s) => s.done).length;
  const total = steps.length;
  const isEditing = editing && !readOnly && total > 0;

  useEffect(() => {
    if (adding !== null && document.activeElement !== newRef.current) newRef.current?.focus();
  }, [adding]);
  // Hết bước thì về chế độ đánh dấu (không còn gì để sửa)
  useEffect(() => {
    if (total === 0 && editing) setEditing(false);
  }, [total, editing]);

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
          const el = document.activeElement;
          if (el instanceof HTMLElement && e.currentTarget.contains(el)) el.blur(); // lưu chữ đang sửa trước khi đổi chế độ
          setEditing(false);
        }
      }}
    >
      <div className={styles.header}>
        {header}
        {!readOnly && total > 0 && (
          <div className={styles.modes} role="group" aria-label="Chế độ các bước">
            <button
              type="button"
              className={`${styles.mode} ${!isEditing ? styles.modeOn : ''}`}
              aria-pressed={!isEditing}
              aria-label="Đánh dấu các bước"
              title="Đánh dấu: bấm vào dòng để tick"
              onClick={() => setEditing(false)}
            >
              <ListChecks size={15} />
            </button>
            <button
              type="button"
              className={`${styles.mode} ${isEditing ? styles.modeOn : ''}`}
              aria-pressed={isEditing}
              aria-label="Sửa các bước"
              title="Sửa: đổi chữ, thứ tự, xoá bước"
              onClick={() => setEditing(true)}
            >
              <Pencil size={14} />
            </button>
          </div>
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
            {steps.map((s, i) => (
              <li key={i}>
                {isEditing ? (
                  <div className={styles.row}>
                    <span className={`${styles.box} ${styles.boxDim} ${s.done ? styles.boxOn : ''}`} aria-hidden="true">
                      {s.done && <Check size={13} strokeWidth={3} />}
                    </span>
                    <input
                      className={`${styles.text} ${styles.input} ${s.done ? styles.textDone : ''}`}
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
                    {total > 1 && (
                      <>
                        <button
                          type="button"
                          className={`${styles.icon} ${i === 0 ? styles.iconHidden : ''}`}
                          aria-label={`Đưa bước «${s.text}» lên`}
                          tabIndex={i === 0 ? -1 : undefined}
                          onClick={() => move(i, -1)}
                        >
                          <ArrowUp size={15} />
                        </button>
                        <button
                          type="button"
                          className={`${styles.icon} ${i === total - 1 ? styles.iconHidden : ''}`}
                          aria-label={`Đưa bước «${s.text}» xuống`}
                          tabIndex={i === total - 1 ? -1 : undefined}
                          onClick={() => move(i, 1)}
                        >
                          <ArrowDown size={15} />
                        </button>
                      </>
                    )}
                    <button type="button" className={`${styles.icon} ${styles.iconDanger}`} aria-label={`Xoá bước «${s.text}»`} onClick={() => remove(i)}>
                      <X size={16} />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={s.done}
                    aria-label={s.text}
                    className={`${styles.row} ${styles.tickRow}`}
                    disabled={readOnly}
                    onClick={() => toggle(i)}
                  >
                    <span className={`${styles.box} ${s.done ? styles.boxOn : ''}`} aria-hidden="true">
                      {s.done && <Check size={13} strokeWidth={3} />}
                    </span>
                    <span className={`${styles.text} ${s.done ? styles.textDone : ''}`}>{s.text}</span>
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
        {adding !== null && (
          <div className={`${styles.row} ${styles.newRow}`}>
            <span className={`${styles.box} ${isEditing ? styles.boxDim : ''}`} aria-hidden="true" />
            <input
              ref={newRef}
              className={`${styles.text} ${styles.input}`}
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
                  (e.target as HTMLInputElement).blur(); // bỏ chọn trước, ô được gỡ sau
                }
              }}
            />
          </div>
        )}
        {!readOnly && (
          <button
            type="button"
            className={`${styles.row} ${styles.addRow}`}
            // giữ chọn ở dòng đang gõ để bấm nút là lưu dòng đó rồi mở dòng mới
            onMouseDown={(e) => adding !== null && e.preventDefault()}
            onClick={() => (adding !== null ? commitNew(true) : setAdding(''))}
          >
            <span className={styles.addIcon} aria-hidden="true">
              <Plus size={16} />
            </span>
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
