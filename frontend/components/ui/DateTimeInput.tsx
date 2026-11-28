'use client';

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ChevronLeft, ChevronRight, Clock, X } from 'lucide-react';
import { localDateKey, parseTime } from '@/lib/datetime';
import styles from './DateTimeInput.module.css';

const pad = (n: number) => String(n).padStart(2, '0');
const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const;
const QUICK_TIMES = ['09:00', '12:00', '17:00', '23:59'] as const;
const POPOVER_W = 276;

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

/** Sinh 42 ô ngày (6 hàng × 7 cột, bắt đầu từ Thứ Hai) cho tháng đang xem. */
function buildMonthCells(year: number, month0: number) {
  const firstOfMonth = new Date(year, month0, 1);
  // getDay(): CN=0, T2=1 ... T7=6 → đổi về T2=0 ... CN=6
  const startOffset = (firstOfMonth.getDay() + 6) % 7;
  const startDate = new Date(year, month0, 1 - startOffset);
  const cells: { key: string; day: number; outside: boolean }[] = [];
  for (let i = 0; i < 42; i++) {
    const cur = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + i);
    cells.push({
      key: localDateKey(cur),
      day: cur.getDate(),
      outside: cur.getMonth() !== month0,
    });
  }
  return cells;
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
 * Ô ngày giờ kiểu Việt kèm Popover Lịch tiếng Việt hiện đại (T2 → CN + giờ 24h):
 * - Gõ trực tiếp "06/11/2026 17:00" (hoặc "6/11 17h") hoặc bấm biểu tượng lịch 📅 để chọn trên Popover.
 * - Đồng bộ hoàn toàn giao diện Sáng/Tối và quy tắc đóng từng lớp với các Popover khác.
 */
export default function DateTimeInput({
  value,
  onChange,
  dateOnly = false,
  clearable = false,
  className,
  disabled,
  required,
  ...rest
}: Props) {
  const [text, setText] = useState(toDisplay(value));
  const [bad, setBad] = useState(false);
  const [open, setOpen] = useState(false);

  const selectedDay = value ? value.slice(0, 10) : '';
  const selectedTime = !dateOnly && value.length >= 16 ? value.slice(11, 16) : '23:59';

  const [viewYear, setViewYear] = useState(() => {
    const y = Number(selectedDay.slice(0, 4));
    return y || new Date().getFullYear();
  });
  const [viewMonth, setViewMonth] = useState(() => {
    const m = Number(selectedDay.slice(5, 7));
    return m ? m - 1 : new Date().getMonth();
  });
  const [timeDraft, setTimeDraft] = useState(selectedTime);
  const [pos, setPos] = useState<{ top?: number; bottom?: number; left: number }>({ top: 0, left: 0 });

  const wrapRef = useRef<HTMLSpanElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  // Giá trị đổi từ bên ngoài (nạp dữ liệu, phân tích câu) thì hiển thị lại
  useEffect(() => {
    setText(toDisplay(value));
    setBad(false);
    if (value.length >= 16) setTimeDraft(value.slice(11, 16));
    else if (!value) setTimeDraft('23:59');
  }, [value]);

  const openCalendar = () => {
    if (disabled) return;
    if (open) {
      setOpen(false);
      return;
    }
    const baseDay = selectedDay || localDateKey(new Date());
    setViewYear(Number(baseDay.slice(0, 4)));
    setViewMonth(Number(baseDay.slice(5, 7)) - 1);
    setTimeDraft(!dateOnly && value.length >= 16 ? value.slice(11, 16) : '23:59');
    setOpen(true);
  };

  const updatePos = useCallback(() => {
    const el = wrapRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const w = Math.min(POPOVER_W, window.innerWidth - 20);
    const estH = popoverRef.current?.offsetHeight || (dateOnly ? 308 : 394);
    const spaceBelow = window.innerHeight - r.bottom;
    const spaceAbove = r.top;
    const left = Math.max(10, Math.min(r.left, window.innerWidth - w - 10));

    if (spaceBelow >= estH + 10 || spaceBelow >= spaceAbove) {
      setPos({ top: Math.round(r.bottom + 6), left: Math.round(left) });
    } else {
      setPos({ bottom: Math.round(window.innerHeight - r.top + 6), left: Math.round(left) });
    }
  }, [dateOnly]);

  useLayoutEffect(() => {
    if (!open) return;
    updatePos();
    window.addEventListener('resize', updatePos);
    window.addEventListener('scroll', updatePos, true);
    return () => {
      window.removeEventListener('resize', updatePos);
      window.removeEventListener('scroll', updatePos, true);
    };
  }, [open, updatePos]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node | null;
      if (t && (wrapRef.current?.contains(t) || popoverRef.current?.contains(t))) return;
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

  const shiftMonth = (delta: -1 | 1) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const resolvedTime = () => {
    const parsed = parseTime(timeDraft);
    return parsed && parsed.length === 5 ? parsed : selectedTime;
  };

  const pickDay = (dayKey: string) => {
    setBad(false);
    if (dateOnly) {
      onChange(dayKey);
      setOpen(false);
      return;
    }
    const t = resolvedTime();
    setTimeDraft(t);
    onChange(`${dayKey}T${t}`);
  };

  const applyTimeString = (nextTime: string) => {
    const parsed = parseTime(nextTime);
    if (!parsed || parsed.length !== 5) {
      setTimeDraft(selectedTime);
      return;
    }
    setTimeDraft(parsed);
    const dayKey = selectedDay || localDateKey(new Date());
    setBad(false);
    onChange(`${dayKey}T${parsed}`);
  };

  const cells = useMemo(() => buildMonthCells(viewYear, viewMonth), [viewYear, viewMonth]);
  const todayKey = localDateKey(new Date());
  const showClear = clearable && !!value && !disabled;

  return (
    <span
      ref={wrapRef}
      className={`${styles.wrap} ${showClear ? styles.hasClear : ''} ${bad ? styles.bad : ''} ${className ?? ''}`}
    >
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
              setOpen(false);
              onChange('');
            }}
          >
            <X size={13} />
          </button>
        )}
        <button
          type="button"
          className={`${styles.pick} ${open ? styles.pickOpen : ''}`}
          tabIndex={-1}
          disabled={disabled}
          aria-label="Chọn từ lịch"
          aria-expanded={open}
          title="Chọn từ lịch"
          onClick={openCalendar}
        >
          <Calendar size={15} />
        </button>
      </span>
      {bad && <span className={styles.err}>{dateOnly ? 'Gõ dạng 06/11/2026' : 'Gõ dạng 06/11/2026 17:00'}</span>}

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popoverRef}
            role="dialog"
            aria-label="Bảng chọn lịch"
            data-calendar-popover="true"
            className={styles.popover}
            style={{
              width: Math.min(POPOVER_W, typeof window !== 'undefined' ? window.innerWidth - 20 : POPOVER_W),
              left: pos.left,
              ...(pos.top !== undefined ? { top: pos.top } : { bottom: pos.bottom }),
            }}
          >
            <div className={styles.calHeader}>
              <span className={styles.calMonthTitle}>
                Tháng {viewMonth + 1}, {viewYear}
              </span>
              <span className={styles.calNav}>
                <button
                  type="button"
                  className={styles.calNavBtn}
                  aria-label="Tháng trước"
                  onClick={() => shiftMonth(-1)}
                >
                  <ChevronLeft size={15} />
                </button>
                <button
                  type="button"
                  className={styles.calNavBtn}
                  aria-label="Tháng sau"
                  onClick={() => shiftMonth(1)}
                >
                  <ChevronRight size={15} />
                </button>
              </span>
            </div>

            <div className={styles.weekdays} aria-hidden="true">
              {WEEKDAYS.map((w) => (
                <span key={w} className={styles.weekday}>
                  {w}
                </span>
              ))}
            </div>

            <div className={styles.daysGrid}>
              {cells.map((c) => {
                const isSelected = c.key === selectedDay;
                const isToday = c.key === todayKey;
                return (
                  <button
                    key={c.key}
                    type="button"
                    data-day={c.key}
                    className={`${styles.dayBtn} ${c.outside ? styles.dayOutside : ''} ${isToday ? styles.dayToday : ''} ${
                      isSelected ? styles.daySelected : ''
                    }`}
                    onClick={() => pickDay(c.key)}
                  >
                    {c.day}
                  </button>
                );
              })}
            </div>

            {!dateOnly && (
              <div className={styles.timeSection}>
                <div className={styles.timeHeaderRow}>
                  <span className={styles.timeLabel}>
                    <Clock size={13} aria-hidden="true" />
                    <span>Giờ (24h)</span>
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    aria-label="Giờ phút"
                    placeholder="23:59"
                    className={styles.timeInput}
                    value={timeDraft}
                    onChange={(e) => setTimeDraft(e.target.value)}
                    onBlur={() => applyTimeString(timeDraft)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        applyTimeString(timeDraft);
                        setOpen(false);
                      }
                    }}
                  />
                </div>
                <div className={styles.quickTimeRow}>
                  {QUICK_TIMES.map((qt) => {
                    const activeQt = selectedTime === qt && !!selectedDay;
                    return (
                      <button
                        key={qt}
                        type="button"
                        className={`${styles.quickTimePill} ${activeQt ? styles.quickTimePillActive : ''}`}
                        onClick={() => applyTimeString(qt)}
                      >
                        {qt}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className={styles.calFooter}>
              <button
                type="button"
                className={styles.calGhostBtn}
                onClick={() => {
                  const now = new Date();
                  const tKey = localDateKey(now);
                  setViewYear(now.getFullYear());
                  setViewMonth(now.getMonth());
                  pickDay(tKey);
                }}
              >
                Hôm nay
              </button>
              {value && (
                <button
                  type="button"
                  className={styles.calClearBtn}
                  onClick={() => {
                    setText('');
                    setBad(false);
                    onChange('');
                    setOpen(false);
                  }}
                >
                  Xoá
                </button>
              )}
              {!dateOnly && (
                <button
                  type="button"
                  className={styles.calDoneBtn}
                  onClick={() => {
                    if (!selectedDay) {
                      pickDay(todayKey);
                    } else {
                      applyTimeString(timeDraft);
                    }
                    setOpen(false);
                  }}
                >
                  Xong
                </button>
              )}
            </div>
          </div>,
          document.body,
        )}
    </span>
  );
}
