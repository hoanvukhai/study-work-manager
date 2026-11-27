'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Repeat } from 'lucide-react';
import DateTimeInput from '@/components/ui/DateTimeInput';
import { isoToLocalInput, localInputToIso } from '@/lib/datetime';
import styles from './RecurrenceField.module.css';

export interface RecurrenceValue {
  freq: 'DAILY' | 'WEEKLY' | 'MONTHLY';
  interval: number;
  until?: string | null;
}

interface Props {
  value: RecurrenceValue | null;
  onChange: (next: RecurrenceValue | null) => void;
  /** Lặp cần có hạn chót (Task) hoặc giờ bắt đầu (Event). */
  hasDate: boolean;
  noun: string; // "công việc" | "sự kiện"
  disabled?: boolean;
}

const FREQ_OPTIONS: { value: '' | RecurrenceValue['freq']; label: string }[] = [
  { value: '', label: 'Không lặp lại' },
  { value: 'DAILY', label: 'Hằng ngày' },
  { value: 'WEEKLY', label: 'Hằng tuần' },
  { value: 'MONTHLY', label: 'Hằng tháng' },
];

const FREQ_UNIT = { DAILY: 'ngày', WEEKLY: 'tuần', MONTHLY: 'tháng' } as const;

export default function RecurrenceField({ value, onChange, hasDate, noun, disabled = false }: Props) {
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLDivElement>(null);
  const untilDay = isoToLocalInput(value?.until).slice(0, 10);
  const locked = disabled || (!hasDate && !value);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (anchorRef.current?.contains(e.target as Node | null)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [open]);

  useEffect(() => {
    if (locked && open) setOpen(false);
  }, [locked, open]);

  const currentOpt = FREQ_OPTIONS.find((o) => o.value === (value?.freq ?? '')) ?? FREQ_OPTIONS[0];

  return (
    <div className={styles.root}>
      <div className={styles.topRow}>
        <div ref={anchorRef} className={styles.anchor}>
          <button
            type="button"
            aria-label="Kiểu lặp lại"
            aria-haspopup="menu"
            aria-expanded={open}
            disabled={locked}
            className={`${styles.trigger} ${value ? styles.triggerActive : ''}`}
            onClick={() => setOpen((v) => !v)}
          >
            <Repeat size={14} className={styles.triggerIcon} aria-hidden="true" />
            <span className={styles.triggerLabel}>{currentOpt.label}</span>
            <ChevronDown size={14} className={`${styles.caret} ${open ? styles.caretOpen : ''}`} aria-hidden="true" />
          </button>

          {open && (
            <div className={styles.popover} role="menu" aria-label="Chọn kiểu lặp lại">
              {FREQ_OPTIONS.map((opt) => {
                const current = (value?.freq ?? '') === opt.value;
                return (
                  <button
                    key={opt.value || 'NONE'}
                    type="button"
                    role="menuitem"
                    className={`${styles.option} ${current ? styles.optionCurrent : ''}`}
                    onClick={() => {
                      const freq = opt.value;
                      onChange(freq ? { freq, interval: value?.interval ?? 1, until: value?.until ?? null } : null);
                      setOpen(false);
                    }}
                  >
                    <span className={styles.optionLabel}>{opt.label}</span>
                    {current && <Check size={14} className={styles.checkIcon} aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {value && (
          <div className={styles.intervalGroup}>
            <span>mỗi</span>
            <input
              aria-label="Khoảng lặp"
              type="number"
              min={1}
              max={52}
              disabled={disabled}
              className={styles.intervalInput}
              value={value.interval}
              onChange={(e) => onChange({ ...value, interval: Math.min(52, Math.max(1, Number(e.target.value) || 1)) })}
            />
            <span>{FREQ_UNIT[value.freq]}</span>
          </div>
        )}
      </div>

      {value && (
        <div className={styles.untilCard}>
          <div className={styles.untilRow}>
            <span className={styles.untilLabel}>Lặp đến hết ngày</span>
            <DateTimeInput
              dateOnly
              clearable
              disabled={disabled}
              className={styles.untilInput}
              aria-label="Lặp đến hết ngày"
              value={untilDay}
              onChange={(day) => onChange({ ...value, until: day ? localInputToIso(`${day}T23:59`) : null })}
            />
            {!untilDay && <span className={styles.untilHint}>(để trống = lặp mãi)</span>}
          </div>
          <div className={styles.note}>
            {noun === 'công việc'
              ? 'Khi đánh dấu xong, hệ thống tự tạo lần kế tiếp (bỏ qua các lần đã lỡ).'
              : 'Sau khi sự kiện bắt đầu, hệ thống tự tạo lần kế tiếp.'}
          </div>
        </div>
      )}

      {!hasDate && !value && (
        <div className={styles.note}>
          Đặt {noun === 'công việc' ? 'hạn chót' : 'giờ bắt đầu'} trước để bật lặp lại.
        </div>
      )}
    </div>
  );
}
