'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, ChevronDown, Repeat } from 'lucide-react';
import { useToast } from '@/components/ui';
import DateTimeInput from '@/components/ui/DateTimeInput';
import { useCreateObject } from '@/hooks/useObjects';
import { linkSource } from '@/lib/link-source';
import { spaceUrl } from '@/lib/space-url';
import { dayToIso, localDateKey, parseTime } from '@/lib/datetime';
import type { AppObject } from '@/lib/objects-api';
import styles from './Capture.module.css';

/** Các cách thêm riêng của từng loại (plan/12 «Thêm theo khu»). Việc nằm ở TaskAdd. */
interface FormProps {
  spaceId: string;
  /** Chữ đã gõ ở loại khác trong hộp Thêm nhanh, mang sang khi đổi loại. */
  initialText?: string;
  onTextChange?: (text: string) => void;
  onAdded: (created: AppObject) => void;
  onCancel: () => void;
}

const pad = (n: number) => String(n).padStart(2, '0');
const onEnter = (fn: () => void) => (e: React.KeyboardEvent) => {
  if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
    e.preventDefault();
    fn();
  }
};

function useAutoFocus<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return ref;
}

function Actions({ onCancel, onSubmit, disabled, busy, label = 'Thêm ↵' }: { onCancel: () => void; onSubmit: () => void; disabled: boolean; busy: boolean; label?: string }) {
  return (
    <div className={styles.actions}>
      <button type="button" className={styles.cancel} onClick={onCancel}>
        Huỷ
      </button>
      <button type="button" className={styles.submit} onClick={onSubmit} disabled={disabled || busy}>
        {busy ? 'Đang thêm…' : label}
      </button>
    </div>
  );
}

/* ---------------- Sự kiện (khu Thời gian) ---------------- */

/** Giờ bắt đầu gợi ý: hôm nay thì giờ chẵn kế tiếp, ngày khác thì 09:00. */
function defaultStart(day: string): string {
  const now = new Date();
  if (day !== localDateKey(now)) return '09:00';
  return `${pad(Math.min(now.getHours() + 1, 23))}:00`;
}
function plusHour(t: string): string {
  const [h, m] = t.split(':').map(Number);
  return h >= 23 ? '23:59' : `${pad(h + 1)}:${pad(m)}`;
}

/**
 * Sự kiện: tên, ngày, từ giờ đến giờ (hoặc cả ngày), lặp lại. `date` = ngày vừa bấm trên Lịch; `startTime`, `endTime`,
 * `allDay` = khoảng giờ vừa bấm hoặc kéo chọn trên lưới giờ (QD-64).
 */
export function EventAdd({
  spaceId,
  date,
  startTime,
  endTime,
  allDay: initialAllDay,
  initialText,
  onTextChange,
  onAdded,
  onCancel,
}: FormProps & { date?: string; startTime?: string; endTime?: string; allDay?: boolean }) {
  const toast = useToast();
  const create = useCreateObject({ undoable: true });
  const startDay = date ?? localDateKey(new Date());
  const [title, setTitle] = useState(initialText ?? '');
  const [day, setDay] = useState(startDay);
  const [allDay, setAllDay] = useState(!!initialAllDay);
  const [from, setFrom] = useState(() => startTime ?? defaultStart(startDay));
  const [to, setTo] = useState(() => endTime ?? plusHour(startTime ?? defaultStart(startDay)));
  const [toTouched, setToTouched] = useState(() => !!endTime);
  const [repeat, setRepeat] = useState<'' | 'DAILY' | 'WEEKLY' | 'MONTHLY'>('');
  const [repeatOpen, setRepeatOpen] = useState(false);
  const [err, setErr] = useState('');
  const inputRef = useAutoFocus<HTMLInputElement>();
  const repeatAnchorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!repeatOpen) return;
    const onDown = (e: MouseEvent) => {
      if (repeatAnchorRef.current && !repeatAnchorRef.current.contains(e.target as Node)) setRepeatOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setRepeatOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [repeatOpen]);

  const repeatOptions: { value: '' | 'DAILY' | 'WEEKLY' | 'MONTHLY'; label: string }[] = [
    { value: '', label: 'Không lặp' },
    { value: 'DAILY', label: 'Hằng ngày' },
    { value: 'WEEKLY', label: 'Hằng tuần' },
    { value: 'MONTHLY', label: 'Hằng tháng' },
  ];
  const currentRepeatLabel = repeatOptions.find((o) => o.value === repeat)?.label ?? 'Không lặp';

  // Chỉ chuẩn hoá ô «Từ»; giờ kết thúc chỉ tự dời khi đang gõ ô «Từ» và người dùng chưa tự sửa ô «Đến» (TG-5)
  const tidyFrom = () => {
    const f = parseTime(from);
    if (f) setFrom(f);
  };

  const submit = async () => {
    const name = title.trim();
    if (!name || create.isPending) return;
    if (!day) {
      setErr('Chọn ngày cho sự kiện.');
      return;
    }
    let startAt: string | null;
    let endAt: string | null;
    if (allDay) {
      startAt = dayToIso(day, '00:00');
      endAt = dayToIso(day, '23:59');
    } else {
      const f = parseTime(from);
      const t = parseTime(to);
      if (!f) {
        setErr('Giờ bắt đầu gõ dạng 14:00.');
        return;
      }
      if (t === null) {
        setErr('Giờ kết thúc gõ dạng 15:00.');
        return;
      }
      if (t && t <= f) {
        setErr('Giờ kết thúc phải sau giờ bắt đầu.');
        return;
      }
      startAt = dayToIso(day, f);
      endAt = t ? dayToIso(day, t) : null;
    }
    setErr('');
    try {
      const created = await create.mutateAsync({
        type: 'EVENT',
        title: name,
        spaceId,
        ...(startAt && { startAt }),
        ...(endAt && { endAt }),
        ...(repeat && { recurrence: { freq: repeat, interval: 1 } }),
      });
      onAdded(created);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Không thêm được sự kiện');
    }
  };

  return (
    <div className={styles.form}>
      <input
        ref={inputRef}
        className={styles.bigInput}
        value={title}
        maxLength={255}
        placeholder="Tên sự kiện: Họp nhóm, Thi giữa kỳ…"
        aria-label="Tên sự kiện"
        onChange={(e) => {
          setTitle(e.target.value);
          onTextChange?.(e.target.value);
        }}
        onKeyDown={onEnter(() => void submit())}
      />
      <div className={styles.fields}>
        <label className={styles.field}>
          <span>Ngày</span>
          <DateTimeInput dateOnly value={day} onChange={setDay} aria-label="Ngày" />
        </label>
        {!allDay && (
          <>
            <label className={styles.field}>
              <span>Từ</span>
              <input
                className={styles.timeInput}
                value={from}
                inputMode="numeric"
                placeholder="14:00"
                aria-label="Từ"
                onChange={(e) => {
                  const v = e.target.value;
                  setFrom(v);
                  const f = parseTime(v);
                  if (f && !toTouched) setTo(plusHour(f));
                }}
                onBlur={tidyFrom}
              />
            </label>
            <label className={styles.field}>
              <span>Đến</span>
              <input
                className={styles.timeInput}
                value={to}
                inputMode="numeric"
                placeholder="15:00"
                aria-label="Đến"
                onChange={(e) => {
                  setToTouched(true);
                  setTo(e.target.value);
                }}
                onBlur={() => {
                  const t = parseTime(to);
                  if (t) setTo(t);
                }}
              />
            </label>
          </>
        )}
        <label className={styles.check}>
          <input type="checkbox" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} /> Cả ngày
        </label>
        <div className={styles.field}>
          <span>Lặp lại</span>
          <div ref={repeatAnchorRef} className={styles.prioAnchor}>
            <button
              type="button"
              className={`${styles.selectTrigger} ${repeat ? styles.prioTriggerActive : ''}`}
              aria-label="Lặp lại"
              aria-haspopup="menu"
              aria-expanded={repeatOpen}
              onClick={() => setRepeatOpen((v) => !v)}
            >
              <Repeat size={13} aria-hidden="true" />
              <span>{currentRepeatLabel}</span>
              <ChevronDown size={14} className={`${styles.prioCaret} ${repeatOpen ? styles.prioCaretOpen : ''}`} aria-hidden="true" />
            </button>
            {repeatOpen && (
              <div className={styles.prioPopover} role="menu" aria-label="Chọn kiểu lặp lại" data-inner-popover="true">
                {repeatOptions.map((opt) => {
                  const selected = repeat === opt.value;
                  return (
                    <button
                      key={opt.value || 'none'}
                      type="button"
                      role="menuitemradio"
                      aria-checked={selected}
                      className={`${styles.prioOption} ${selected ? styles.prioOptionCurrent : ''}`}
                      onClick={() => {
                        setRepeat(opt.value);
                        setRepeatOpen(false);
                      }}
                    >
                      <span className={styles.prioOptionLabel}>{opt.label}</span>
                      {selected && <Check size={14} className={styles.prioCheck} aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
      {err && (
        <p className={styles.err} role="alert">
          {err}
        </p>
      )}
      <Actions onCancel={onCancel} onSubmit={() => void submit()} disabled={!title.trim()} busy={create.isPending} />
    </div>
  );
}

/* ---------------- Ghi chú từ liên kết (trước là Tài liệu của khu Thư viện, gộp vào Ghi chú ở QD-61) ---------------- */

/** Tên gợi ý từ liên kết: dịch vụ quen thuộc (YouTube, Google Docs, Drive…) thì theo dịch vụ, không thì đoạn cuối đường dẫn kèm tên miền. */
export function titleFromUrl(raw: string): string {
  const s = raw.trim();
  if (!s) return '';
  const known = linkSource(s);
  if (known) return known.title;
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    const host = u.hostname.replace(/^www\./, '');
    const last = decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() ?? '')
      .replace(/\.[a-z0-9]{1,5}$/i, '')
      .replace(/[-_+]+/g, ' ')
      .trim();
    return (last ? `${last} (${host})` : host).slice(0, 255);
  } catch {
    return '';
  }
}

/** Liên kết người dùng dán: thiếu https:// thì thêm; sai thì trả null. */
export function normalizeUrl(raw: string): string | null {
  const s = raw.trim();
  if (!s) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    return u.hostname.includes('.') ? u.href : null;
  } catch {
    return null;
  }
}

/**
 * Ghi chú từ liên kết (QD-61): dán liên kết (web, YouTube, Google Drive/Docs, OneDrive…) là có một ghi chú có nguồn;
 * tên tự điền, sửa được. App không nhận tải tệp lên (QD-45): tệp để ở dịch vụ lưu trữ rồi dán liên kết.
 */
export function LinkNoteAdd({ spaceId, initialText, onTextChange, onAdded, onCancel }: FormProps) {
  const toast = useToast();
  const create = useCreateObject({ undoable: true });
  const [url, setUrl] = useState('');
  const [name, setName] = useState(initialText ?? '');
  const [named, setNamed] = useState(!!initialText?.trim());
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const urlRef = useAutoFocus<HTMLInputElement>();

  const auto = titleFromUrl(url);
  const shownName = named ? name : auto;
  const hasSource = !!url.trim();
  const source = linkSource(url);

  const submit = async () => {
    if (!hasSource || busy) return;
    const title = (shownName.trim() || auto).slice(0, 255);
    if (!title) {
      setErr('Đặt tên cho ghi chú.');
      return;
    }
    const link = normalizeUrl(url);
    if (!link) {
      setErr('Liên kết chưa đúng, ví dụ https://…');
      return;
    }
    setErr('');
    setBusy(true);
    try {
      const created = await create.mutateAsync({ type: 'NOTE', title, spaceId, url: link });
      onAdded(created);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Không thêm được ghi chú');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={styles.form}>
      <input
        ref={urlRef}
        className={styles.bigInput}
        type="url"
        value={url}
        placeholder="Dán liên kết: Google Drive, Docs, GitHub, bài viết…"
        aria-label="Liên kết"
        onChange={(e) => setUrl(e.target.value)}
        onKeyDown={onEnter(() => void submit())}
      />
      <p className={styles.hint}>{source ? `Nhận ra: ${source.label}.` : 'Tệp (PDF, Word, ảnh…) thì để ở Google Drive hoặc OneDrive, rồi dán liên kết chia sẻ vào đây.'}</p>

      <label className={styles.field}>
        <span>Tên ghi chú</span>
        <input
          value={shownName}
          maxLength={255}
          placeholder="Tự điền theo liên kết"
          aria-label="Tên ghi chú"
          onChange={(e) => {
            setNamed(true);
            setName(e.target.value);
            onTextChange?.(e.target.value);
          }}
          onKeyDown={onEnter(() => void submit())}
        />
      </label>
      {err && (
        <p className={styles.err} role="alert">
          {err}
        </p>
      )}
      <Actions onCancel={onCancel} onSubmit={() => void submit()} disabled={!hasSource} busy={busy} />
    </div>
  );
}

/* ---------------- Ghi chú (trong hộp Thêm nhanh) ---------------- */

/** Ghi chú mở trang viết riêng; ở hộp Thêm nhanh chỉ hỏi tên (để trống cũng được) rồi mở trang. */
export function NoteQuickAdd({ spaceId, initialText, onTextChange, onDone }: Omit<FormProps, 'onAdded' | 'onCancel'> & { onDone: () => void }) {
  const router = useRouter();
  const [title, setTitle] = useState(initialText ?? '');
  const inputRef = useAutoFocus<HTMLInputElement>();
  const go = () => {
    const t = title.trim();
    onDone();
    router.push(spaceUrl(spaceId, `/notes/new${t ? `?title=${encodeURIComponent(t)}` : ''}`));
  };
  return (
    <div className={styles.form}>
      <input
        ref={inputRef}
        className={styles.bigInput}
        value={title}
        maxLength={255}
        placeholder="Tiêu đề ghi chú (để trống cũng được)"
        aria-label="Tiêu đề ghi chú"
        onChange={(e) => {
          setTitle(e.target.value);
          onTextChange?.(e.target.value);
        }}
        onKeyDown={onEnter(go)}
      />
      <p className={styles.hint}>Ghi chú mở trang viết riêng; gõ là tự lưu.</p>
      <Actions onCancel={onDone} onSubmit={go} disabled={false} busy={false} label="Mở trang viết ↵" />
    </div>
  );
}
