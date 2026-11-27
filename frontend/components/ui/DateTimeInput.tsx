'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Calendar, X } from 'lucide-react';
import styles from './DateTimeInput.module.css';

const pad = (n: number) => String(n).padStart(2, '0');

/** "2026-11-06T17:00" → "06/11/2026 17:00" (24 giờ, ngày trước tháng). */
export function toDisplay(value: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(value);
  if (!m) return '';
  return `${m[3]}/${m[2]}/${m[1]}${m[4] ? ` ${m[4]}:${m[5]}` : ''}`;
}

/**
 * Hiểu các cách gõ: "6/11 17h", "06/11/2026 17:30", "6-11-2026", "17h30" (hôm nay).
 * Trả "YYYY-MM-DDTHH:mm" (hoặc "YYYY-MM-DD" khi dateOnly) hoặc null nếu không hiểu.
 */
export function parseDisplay(text: string, dateOnly = false, now: Date = new Date()): string | null {
  const t = text.trim().toLowerCase();
  if (!t) return null;
  let y = now.getFullYear();
  let mo = now.getMonth() + 1;
  let d = now.getDate();
  let hh = 0;
  let mm = 0;
  let rest = t;
  const dm = /(\d{1,2})[/\-.](\d{1,2})(?:[/\-.](\d{2,4}))?/.exec(rest);
  if (dm) {
    d = Number(dm[1]);
    mo = Number(dm[2]);
    if (dm[3]) y = dm[3].length === 2 ? 2000 + Number(dm[3]) : Number(dm[3]);
    rest = rest.replace(dm[0], ' ');
  }
  const tm = /(\d{1,2})\s*(?::|h|giờ)\s*(\d{2})?/.exec(rest);
  if (tm) {
    hh = Number(tm[1]);
    mm = tm[2] ? Number(tm[2]) : 0;
  } else if (!dm) return null;
  const date = new Date(y, mo - 1, d, hh, mm);
  if (hh > 23 || mm > 59 || date.getMonth() !== mo - 1 || date.getDate() !== d) return null;
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return dateOnly ? day : `${day}T${pad(hh)}:${pad(mm)}`;
}

interface Props {
  /** "YYYY-MM-DDTHH:mm" (hoặc "YYYY-MM-DD" khi dateOnly), rỗng = chưa chọn. */
  value: string;
  onChange: (value: string) => void;
  dateOnly?: boolean;
  clearable?: boolean;
  className?: string;
  'aria-label'?: string;
  required?: boolean;
  disabled?: boolean;
}

/**
 * Ô ngày giờ kiểu Việt: gõ "06/11/2026 17:00" (hoặc "6/11 17h") hoặc bấm biểu tượng lịch để chọn.
 * Thay cho <input type="datetime-local"> vì ô gốc hiện kiểu Mỹ (mm/dd/yyyy, AM/PM) theo ngôn ngữ trình duyệt.
 */
export default function DateTimeInput({ value, onChange, dateOnly = false, clearable = false, className, disabled, required, ...rest }: Props) {
  const [text, setText] = useState(toDisplay(value));
  const [bad, setBad] = useState(false);
  const native = useRef<HTMLInputElement>(null);

  // Giá trị đổi từ bên ngoài (nạp dữ liệu, phân tích câu) thì hiển thị lại
  useEffect(() => {
    setText(toDisplay(value));
    setBad(false);
  }, [value]);

  const commit = () => {
    if (!text.trim()) {
      setBad(false);
      if (value) onChange('');
      return;
    }
    const parsed = parseDisplay(text, dateOnly);
    if (parsed === null) return setBad(true);
    setBad(false);
    if (parsed !== value) onChange(parsed);
    else setText(toDisplay(parsed));
  };

  const showClear = clearable && !!value && !disabled;

  return (
    <span className={`${styles.wrap} ${showClear ? styles.hasClear : ''} ${bad ? styles.bad : ''} ${className ?? ''}`}>
      <input
        type="text"
        inputMode="numeric"
        className={styles.text}
        value={text}
        placeholder={dateOnly ? 'dd/mm/yyyy' : 'dd/mm/yyyy hh:mm'}
        aria-label={rest['aria-label']}
        aria-invalid={bad}
        required={required}
        disabled={disabled}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit();
        }}
      />
      <span className={styles.actions}>
        {showClear && (
          <button
            type="button"
            className={styles.clear}
            tabIndex={-1}
            aria-label="Xoá ngày"
            title="Xoá ngày"
            onClick={() => {
              setText('');
              setBad(false);
              onChange('');
            }}
          >
            <X size={13} />
          </button>
        )}
        <button
          type="button"
          className={styles.pick}
          tabIndex={-1}
          disabled={disabled}
          aria-label="Chọn từ lịch"
          title="Chọn từ lịch"
          onClick={() => {
            const el = native.current;
            if (!el) return;
            if (typeof el.showPicker === 'function') el.showPicker();
            else el.focus();
          }}
        >
          <Calendar size={15} />
        </button>
      </span>
      <input
        ref={native}
        className={styles.native}
        type={dateOnly ? 'date' : 'datetime-local'}
        value={value}
        tabIndex={-1}
        aria-hidden
        onChange={(e) => e.target.value && onChange(e.target.value)}
      />
      {bad && <span className={styles.err}>{dateOnly ? 'Gõ dạng 06/11/2026' : 'Gõ dạng 06/11/2026 17:00'}</span>}
    </span>
  );
}
