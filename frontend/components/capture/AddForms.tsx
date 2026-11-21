'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { FileUp, Link2 } from 'lucide-react';
import { useToast } from '@/components/ui';
import DateTimeInput from '@/components/ui/DateTimeInput';
import { useCreateObject } from '@/hooks/useObjects';
import { uploadAttachment } from '@/lib/extras-api';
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

/** Sự kiện: tên, ngày, từ giờ đến giờ (hoặc cả ngày), lặp lại. `date` = ngày vừa bấm trên Lịch. */
export function EventAdd({ spaceId, date, initialText, onTextChange, onAdded, onCancel }: FormProps & { date?: string }) {
  const toast = useToast();
  const create = useCreateObject({ undoable: true });
  const startDay = date ?? localDateKey(new Date());
  const [title, setTitle] = useState(initialText ?? '');
  const [day, setDay] = useState(startDay);
  const [allDay, setAllDay] = useState(false);
  const [from, setFrom] = useState(() => defaultStart(startDay));
  const [to, setTo] = useState(() => plusHour(defaultStart(startDay)));
  const [repeat, setRepeat] = useState<'' | 'DAILY' | 'WEEKLY' | 'MONTHLY'>('');
  const [err, setErr] = useState('');
  const inputRef = useAutoFocus<HTMLInputElement>();

  // Sửa giờ bắt đầu thì giờ kết thúc dời theo nếu không còn sau giờ bắt đầu
  const tidyFrom = () => {
    const f = parseTime(from);
    if (!f) return;
    setFrom(f);
    const t = parseTime(to);
    if (!t || t <= f) setTo(plusHour(f));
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
              <input className={styles.timeInput} value={from} inputMode="numeric" placeholder="14:00" aria-label="Từ" onChange={(e) => setFrom(e.target.value)} onBlur={tidyFrom} />
            </label>
            <label className={styles.field}>
              <span>Đến</span>
              <input
                className={styles.timeInput}
                value={to}
                inputMode="numeric"
                placeholder="15:00"
                aria-label="Đến"
                onChange={(e) => setTo(e.target.value)}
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
        <label className={styles.field}>
          <span>Lặp lại</span>
          <select value={repeat} aria-label="Lặp lại" onChange={(e) => setRepeat(e.target.value as typeof repeat)}>
            <option value="">Không lặp</option>
            <option value="DAILY">Hằng ngày</option>
            <option value="WEEKLY">Hằng tuần</option>
            <option value="MONTHLY">Hằng tháng</option>
          </select>
        </label>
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

/* ---------------- Mốc (tính năng nhỏ của khu Công việc) ---------------- */

/** Mốc: tên, ngày đích, mô tả ngắn. */
export function MilestoneAdd({ spaceId, initialText, onTextChange, onAdded, onCancel }: FormProps) {
  const toast = useToast();
  const create = useCreateObject({ undoable: true });
  const [title, setTitle] = useState(initialText ?? '');
  const [day, setDay] = useState('');
  const [desc, setDesc] = useState('');
  const inputRef = useAutoFocus<HTMLInputElement>();

  const submit = async () => {
    const name = title.trim();
    if (!name || create.isPending) return;
    const dueDate = day ? dayToIso(day) : null;
    try {
      const created = await create.mutateAsync({
        type: 'TASK',
        kind: 'MILESTONE',
        title: name,
        spaceId,
        ...(dueDate && { dueDate }),
        ...(desc.trim() && { description: desc.trim() }),
      });
      onAdded(created);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Không thêm được mốc');
    }
  };

  return (
    <div className={styles.form}>
      <input
        ref={inputRef}
        className={styles.bigInput}
        value={title}
        maxLength={255}
        placeholder="Tên mốc: Nộp bản thảo chương 1…"
        aria-label="Tên mốc"
        onChange={(e) => {
          setTitle(e.target.value);
          onTextChange?.(e.target.value);
        }}
        onKeyDown={onEnter(() => void submit())}
      />
      <div className={styles.fields}>
        <label className={styles.field}>
          <span>Ngày đích</span>
          <DateTimeInput dateOnly value={day} onChange={setDay} aria-label="Ngày đích" />
        </label>
        <label className={`${styles.field} ${styles.wide}`}>
          <span>Mô tả (không bắt buộc)</span>
          <textarea value={desc} rows={2} maxLength={5000} aria-label="Mô tả" onChange={(e) => setDesc(e.target.value)} />
        </label>
      </div>
      <p className={styles.hint}>Gắn việc vào mốc ngay khi thêm việc (ô «Mốc») để theo dõi tiến độ.</p>
      <Actions onCancel={onCancel} onSubmit={() => void submit()} disabled={!title.trim()} busy={create.isPending} label="Thêm mốc ↵" />
    </div>
  );
}

/* ---------------- Tài liệu (khu Thư viện) ---------------- */

/** Tên gợi ý từ liên kết: «Video YouTube», hoặc đoạn cuối đường dẫn kèm tên miền. */
export function titleFromUrl(raw: string): string {
  const s = raw.trim();
  if (!s) return '';
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    const host = u.hostname.replace(/^www\./, '');
    if (/(^|\.)youtube\.com$/.test(host) || host === 'youtu.be') return 'Video YouTube';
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

/** Tên tài liệu từ tên tệp (bỏ đuôi). */
export const fileTitle = (name: string) => name.replace(/\.[^.]+$/, '').trim().slice(0, 255) || name.slice(0, 255);

/** Tài liệu: dán liên kết hoặc tải tệp lên (chọn hoặc kéo thả); tên tự điền, sửa được. */
export function ReferenceAdd({ spaceId, initialText, onTextChange, onAdded, onCancel }: FormProps) {
  const toast = useToast();
  const qc = useQueryClient();
  const create = useCreateObject({ undoable: true });
  const [mode, setMode] = useState<'link' | 'file'>('link');
  const [url, setUrl] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState(initialText ?? '');
  const [named, setNamed] = useState(!!initialText?.trim());
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const urlRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (mode === 'link') urlRef.current?.focus();
  }, [mode]);

  const auto = mode === 'link' ? titleFromUrl(url) : file ? fileTitle(file.name) : '';
  const shownName = named ? name : auto;
  const hasSource = mode === 'link' ? !!url.trim() : !!file;

  const submit = async () => {
    if (!hasSource || busy) return;
    const title = (shownName.trim() || auto).slice(0, 255);
    if (!title) {
      setErr('Đặt tên cho tài liệu.');
      return;
    }
    let link: string | null = null;
    if (mode === 'link') {
      link = normalizeUrl(url);
      if (!link) {
        setErr('Liên kết chưa đúng, ví dụ https://…');
        return;
      }
    }
    setErr('');
    setBusy(true);
    try {
      const created = await create.mutateAsync({ type: 'REFERENCE', title, spaceId, ...(link && { url: link }) });
      if (mode === 'file' && file) {
        try {
          await uploadAttachment(created.id, file);
          qc.invalidateQueries({ queryKey: ['library'] });
        } catch (e) {
          toast.error(`Đã tạo tài liệu nhưng chưa tải được tệp${e instanceof Error ? `: ${e.message}` : ''}. Mở tài liệu để đính kèm lại.`);
        }
      }
      onAdded(created);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Không thêm được tài liệu');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className={styles.form}
      // Thả tệp lệch ra ngoài ô thì trình duyệt không mở tệp thay cho trang
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => e.preventDefault()}
    >
      <div className={styles.seg} role="group" aria-label="Lấy tài liệu từ">
        <button type="button" aria-pressed={mode === 'link'} onClick={() => setMode('link')}>
          <Link2 size={14} aria-hidden /> Dán liên kết
        </button>
        <button type="button" aria-pressed={mode === 'file'} onClick={() => setMode('file')}>
          <FileUp size={14} aria-hidden /> Tải tệp lên
        </button>
      </div>

      {mode === 'link' ? (
        <input
          ref={urlRef}
          className={styles.bigInput}
          type="url"
          value={url}
          placeholder="Dán liên kết: YouTube, bài viết, tài liệu trên mạng…"
          aria-label="Liên kết"
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={onEnter(() => void submit())}
        />
      ) : (
        <label
          className={`${styles.drop} ${over ? styles.dropOn : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setOver(false);
            const f = e.dataTransfer.files?.[0];
            if (f) setFile(f);
          }}
        >
          <input type="file" className={styles.srOnly} aria-label="Tệp tài liệu" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          <FileUp size={22} aria-hidden />
          {file ? <span className={styles.fileName}>{file.name}</span> : <span>Bấm để chọn tệp, hoặc kéo thả tệp vào đây</span>}
          <span className={styles.hint}>PDF, Word, ảnh…</span>
        </label>
      )}

      <label className={styles.field}>
        <span>Tên tài liệu</span>
        <input
          value={shownName}
          maxLength={255}
          placeholder="Tự điền theo liên kết hoặc tên tệp"
          aria-label="Tên tài liệu"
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
