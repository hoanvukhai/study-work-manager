'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { CalendarDays, Clock, Flag, Info, Plus, Repeat, Target, X } from 'lucide-react';
import { useToast } from '@/components/ui';
import DateTimeInput from '@/components/ui/DateTimeInput';
import { useItemOpener } from '@/components/objects/ItemOpener';
import { useCreateObject, useObjects } from '@/hooks/useObjects';
import { useScope } from '@/lib/scope-context';
import { featureOn } from '@/lib/features';
import { quickAddPreview, type QuickAddParsed } from '@/lib/planning-api';
import { createRelation } from '@/lib/relations-api';
import type { AppObject, Priority, TaskStatus } from '@/lib/objects-api';
import { dayToIso, formatDue, formatMinutes, isoToLocalInput, localDateKey, parseTime } from '@/lib/datetime';
import { recurrenceText } from '@/lib/recurrence-text';
import styles from './Capture.module.css';
import { NEW_MILESTONE, useNewMilestone } from './useNewMilestone';

const PRIORITIES: { value: Priority; label: string }[] = [
  { value: 'URGENT', label: 'Khẩn cấp' },
  { value: 'HIGH', label: 'Cao' },
  { value: 'MEDIUM', label: 'Trung bình' },
  { value: 'LOW', label: 'Thấp' },
];

const SYNTAX_HINT = 'Gõ tự nhiên: «thứ 6 17h», «mai», «!cao», «~2h», «hằng tuần», «mỗi thứ 2 9h». Máy tự điền hạn, ưu tiên, ước lượng, lặp lại; bạn chỉnh lại được.';

const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/** Ba hạn hay dùng: hôm nay, mai, thứ Hai tuần sau (chỉ có ngày, giờ 23:59). */
function quickDays(now = new Date()) {
  const toMonday = (8 - now.getDay()) % 7 || 7;
  return [
    { label: 'Hôm nay', iso: dayToIso(localDateKey(now)) as string },
    { label: 'Mai', iso: dayToIso(localDateKey(addDays(now, 1))) as string },
    { label: 'Tuần sau', iso: dayToIso(localDateKey(addDays(now, toMonday))) as string },
  ];
}

/** Hạn của việc: ba nút nhanh, «Chọn ngày…» (giờ không bắt buộc), hoặc thẻ hạn đang đặt kèm nút bỏ. */
function DueField({ value, onChange }: { value: string | null; onChange: (v: string | null) => void }) {
  const [editing, setEditing] = useState(false);
  const [day, setDay] = useState('');
  const [time, setTime] = useState('');
  const [bad, setBad] = useState(false);
  const days = useMemo(() => quickDays(), []);

  const startEdit = () => {
    const local = value ? isoToLocalInput(value) : '';
    setDay(local.slice(0, 10));
    setTime(local && !local.endsWith('T23:59') ? local.slice(11, 16) : '');
    setBad(false);
    setEditing(true);
  };
  const apply = () => {
    const t = parseTime(time);
    if (!day || t === null) {
      setBad(true);
      return;
    }
    onChange(dayToIso(day, t || null));
    setEditing(false);
  };

  if (editing) {
    return (
      <span className={styles.dueEdit} role="group" aria-label="Chọn hạn" data-native-focus>
        <DateTimeInput dateOnly value={day} onChange={setDay} aria-label="Ngày hạn" />
        <input
          className={styles.time}
          value={time}
          inputMode="numeric"
          placeholder="giờ, không bắt buộc"
          aria-label="Giờ hạn"
          onChange={(e) => setTime(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              e.stopPropagation();
              apply();
            }
          }}
        />
        <button type="button" className={styles.mini} onClick={apply}>
          Đặt hạn
        </button>
        <button type="button" className={styles.miniGhost} onClick={() => setEditing(false)}>
          Huỷ
        </button>
        {bad && <span className={styles.err}>Chọn ngày; giờ gõ dạng 17:00</span>}
      </span>
    );
  }
  if (value) {
    return (
      <span className={`${styles.chip} ${styles.chipOn}`}>
        <button type="button" className={styles.chipMain} onClick={startEdit} aria-label={`Hạn: ${formatDue(value)}`} title="Đổi hạn">
          <CalendarDays size={14} aria-hidden /> {formatDue(value)}
        </button>
        <button type="button" className={styles.chipX} onClick={() => onChange(null)} aria-label="Bỏ hạn" title="Bỏ hạn">
          <X size={12} />
        </button>
      </span>
    );
  }
  return (
    <span className={styles.quickDays} role="group" aria-label="Hạn">
      <CalendarDays size={14} aria-hidden className={styles.dim} />
      {days.map((d) => (
        <button key={d.label} type="button" className={styles.pill} onClick={() => onChange(d.iso)} title={formatDue(d.iso)}>
          {d.label}
        </button>
      ))}
      <button type="button" className={styles.pill} onClick={startEdit}>
        Chọn ngày…
      </button>
    </span>
  );
}

export interface TaskAddProps {
  spaceId: string;
  /**
   * row: dòng «＋ Thêm việc» đầu danh sách (thêm xong ô vẫn mở để gõ tiếp) ·
   * dialog: trong hộp Thêm nhanh / Việc mới (thêm xong thì hộp đóng) ·
   * column: ô gõ gọn trong một cột của Bảng.
   */
  variant: 'row' | 'dialog' | 'column';
  /** Trạng thái của việc mới (cột của Bảng). */
  status?: TaskStatus;
  /** Cột tự đặt của Bảng (QD-49): việc mới vào đúng cột này. */
  columnId?: string;
  /** Hạn điền sẵn (ISO), ví dụ ngày vừa bấm trên Lịch; câu gõ không ghi đè. */
  defaultDue?: string;
  /** Mốc chọn sẵn: «＋ Thêm việc vào mốc» ở tab Mốc (24/11). */
  milestoneId?: string;
  initialText?: string;
  autoFocus?: boolean;
  onTextChange?: (text: string) => void;
  onAdded?: (created: AppObject) => void;
  onCancel?: () => void;
}

/**
 * Cách thêm Việc (plan/12 «Thêm theo khu»): một dòng gõ như nói, máy chủ phân tích ra hạn, ưu tiên, ước lượng và hiện
 * thành thẻ nhỏ để sửa hoặc bỏ. Nút nhanh: Hạn, Ưu tiên; Mốc khi đã bật.
 * Lặp lại và các trường ít dùng khác vẫn ở khung chi tiết.
 */
export default function TaskAdd({ spaceId, variant, status, columnId, defaultDue, milestoneId: presetMilestone, initialText, autoFocus, onTextChange, onAdded, onCancel }: TaskAddProps) {
  const toast = useToast();
  const qc = useQueryClient();
  const opener = useItemOpener();
  const create = useCreateObject({ undoable: true });
  const { spaces } = useScope();
  const space = spaces.find((s) => s.id === spaceId);
  const full = variant !== 'column';
  const milestonesOn = full && featureOn(space?.settings, 'enableMilestones');
  const { data: milestoneData = [] } = useObjects({ type: 'TASK', kind: 'MILESTONE', spaceId }, { enabled: milestonesOn });
  const milestones = milestonesOn ? milestoneData.filter((m) => m.status !== 'DONE' && m.status !== 'CANCELLED') : [];

  const [text, setText] = useState(initialText ?? '');
  const [parsed, setParsed] = useState<{ text: string; p: QuickAddParsed } | null>(null);
  // undefined = theo câu gõ; null = người dùng đã bỏ; giá trị = người dùng đã chọn
  const [due, setDue] = useState<string | null | undefined>(defaultDue);
  const [priority, setPriority] = useState<Priority | undefined>(undefined);
  const [estimate, setEstimate] = useState<number | null | undefined>(undefined);
  const [milestoneId, setMilestoneId] = useState(presetMilestone ?? '');
  // Trong hộp thêm việc thì không mở hộp thứ hai (hộp mốc sẽ thay hộp đang gõ); chỉ dòng thêm việc có «＋ Thêm mốc…»
  const newMilestone = useNewMilestone(variant === 'row' ? spaceId : null);
  /** Luật lặp đã bỏ bằng × trên chip ↻ (gõ ra luật khác thì chip hiện lại). */
  const [repeatOff, setRepeatOff] = useState<string | null>(null);
  const repeatKey = (r?: { freq: string; interval: number } | null) => (r ? `${r.freq}-${r.interval}` : '');
  const [busy, setBusy] = useState(false);
  const [active, setActive] = useState(false);
  const [lastAdded, setLastAdded] = useState<AppObject | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  // Phân tích câu gõ sau 300ms ngừng gõ
  useEffect(() => {
    const t = text.trim();
    if (!t) {
      setParsed(null);
      return;
    }
    let cancelled = false;
    const h = setTimeout(() => {
      quickAddPreview(t)
        .then((p) => {
          if (!cancelled) setParsed({ text: t, p });
        })
        .catch(() => undefined);
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(h);
    };
  }, [text]);

  // Dòng «Đã thêm …» tự ẩn
  useEffect(() => {
    if (!lastAdded) return;
    const h = setTimeout(() => setLastAdded(null), 6000);
    return () => clearTimeout(h);
  }, [lastAdded]);

  const shown = parsed?.p ?? null;
  const fresh = parsed && parsed.text === text.trim() ? parsed.p : null;
  const effDue = due !== undefined ? due : (shown?.dueDate ?? null);
  const effPriority = priority ?? shown?.priority ?? null;
  const effEstimate = estimate !== undefined ? estimate : (shown?.estimatedMinutes ?? null);
  const preview = fresh?.title && fresh.title !== text.trim() ? fresh.title : '';

  const reset = () => {
    setText('');
    onTextChange?.('');
    setParsed(null);
    setDue(defaultDue);
    setPriority(undefined);
    setEstimate(undefined);
    setMilestoneId(presetMilestone ?? '');
    setRepeatOff(null);
  };

  const submit = async () => {
    const raw = text.trim();
    if (!raw || busy) return;
    setBusy(true);
    try {
      // Gõ xong bấm Enter ngay: phân tích lại cho chắc rồi mới tạo
      const p = fresh ?? (await quickAddPreview(raw).catch(() => null));
      const dueIso = due !== undefined ? due : (p?.dueDate ?? null);
      const pr = priority ?? p?.priority ?? null;
      const est = estimate !== undefined ? estimate : (p?.estimatedMinutes ?? null);
      // Lặp lại cần có hạn: bỏ hạn ở chip Hạn thì cũng thôi lặp
      const rec = dueIso && p?.recurrence && repeatKey(p.recurrence) !== repeatOff ? p.recurrence : null;
      const created = await create.mutateAsync({
        type: 'TASK',
        title: (p?.title || raw).slice(0, 255),
        spaceId,
        ...(dueIso && { dueDate: dueIso }),
        ...(pr && { priority: pr }),
        ...(status && { status }),
        ...(columnId && { columnId }),
        ...(est && est > 0 && { estimatedMinutes: est }),
        ...(rec && { recurrence: rec }),
      });
      if (milestoneId) {
        await createRelation({ fromObjectId: milestoneId, toObjectId: created.id, relationType: 'PARENT_OF' }).catch(() =>
          toast.error('Đã thêm việc nhưng chưa gắn được vào mốc. Gắn lại ở khung chi tiết.'),
        );
        qc.invalidateQueries({ queryKey: ['objects'] });
        qc.invalidateQueries({ queryKey: ['relations'] });
      }
      reset();
      onAdded?.(created);
      if (variant !== 'dialog') {
        setLastAdded(created);
        inputRef.current?.focus();
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Không thêm được việc');
    } finally {
      setBusy(false);
    }
  };

  const touched = due !== defaultDue || priority !== undefined || estimate !== undefined || !!milestoneId;
  const showMeta = variant === 'dialog' || (variant === 'row' && (active || !!text.trim() || touched));
  const colSummary =
    variant === 'column'
      ? [effDue && formatDue(effDue), effPriority && effPriority !== 'MEDIUM' && PRIORITIES.find((x) => x.value === effPriority)?.label].filter(Boolean).join(' · ')
      : '';

  // Bấm các nút nhỏ không làm ô gõ mất con trỏ (ô chọn, ô ngày và khung chọn hạn vẫn nhận con trỏ như thường)
  const keepFocus = (e: React.MouseEvent) => {
    const el = e.target as HTMLElement;
    if (el.closest('input, select, textarea, [data-native-focus]')) return;
    if (el.closest('button')) e.preventDefault();
  };
  // Bấm chuột bên trong (kể cả trình duyệt không chuyển con trỏ vào nút) thì không coi là rời khỏi ô thêm
  const pointerInside = useRef(false);
  const blurTimer = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (blurTimer.current !== null) window.clearTimeout(blurTimer.current);
    },
    [],
  );

  return (
    <div
      ref={wrapRef}
      className={`${styles.taskAdd} ${styles[variant]} ${active ? styles.active : ''}`}
      onMouseDownCapture={() => {
        pointerInside.current = true;
        window.setTimeout(() => {
          pointerInside.current = false;
        }, 0);
      }}
      onFocus={() => {
        if (blurTimer.current !== null) {
          window.clearTimeout(blurTimer.current);
          blurTimer.current = null;
        }
        setActive(true);
      }}
      onBlur={(e) => {
        if (pointerInside.current || wrapRef.current?.contains(e.relatedTarget as Node | null)) return;
        if (variant === 'row') {
          // Hoãn thu gọn thanh meta khi rời ô dòng thêm việc để thao tác bấm nút trên danh sách phía dưới không bị nhảy vị trí giữa mousedown và mouseup
          if (blurTimer.current !== null) window.clearTimeout(blurTimer.current);
          blurTimer.current = window.setTimeout(() => {
            blurTimer.current = null;
            if (!wrapRef.current?.contains(document.activeElement)) setActive(false);
          }, 150);
          return;
        }
        setActive(false);
        if (variant === 'column' && !text.trim()) onCancel?.();
      }}
    >
      <div className={styles.lineRow}>
        {variant === 'row' && (
          <span className={styles.plus} aria-hidden>
            <Plus size={13} />
          </span>
        )}
        <input
          ref={inputRef}
          className={styles.line}
          value={text}
          maxLength={255}
          aria-label="Việc mới"
          placeholder={
            variant === 'row'
              ? 'Thêm việc… gõ như nói: Nộp chương 2 thứ 6 17h !cao'
              : variant === 'dialog'
                ? 'Gõ như nói: Nộp chương 2 thứ 6 17h !cao ~2h'
                : 'Tên việc, Enter để thêm'
          }
          onChange={(e) => {
            setText(e.target.value);
            onTextChange?.(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
              e.preventDefault();
              void submit();
            } else if (e.key === 'Escape' && variant !== 'dialog') {
              e.stopPropagation();
              if (variant === 'column') onCancel?.();
              else if (text) reset();
              else inputRef.current?.blur();
            }
          }}
        />
        {variant !== 'dialog' && text.trim() && (
          <button type="button" className={styles.addBtn} onMouseDown={keepFocus} onClick={() => void submit()} disabled={busy}>
            Thêm
          </button>
        )}
        {full && (
          <span className={styles.help} title={SYNTAX_HINT} aria-label={SYNTAX_HINT} role="img">
            <Info size={14} />
          </span>
        )}
      </div>

      {showMeta && (
        <div className={styles.meta} onMouseDown={keepFocus}>
          {preview && (
            <span className={styles.preview} title="Tên việc sau khi máy hiểu câu gõ">
              → {preview}
            </span>
          )}
          <DueField value={effDue} onChange={(v) => setDue(v)} />
          <label className={styles.selectChip} title="Ưu tiên">
            <Flag size={13} aria-hidden />
            <select aria-label="Ưu tiên" value={effPriority ?? 'MEDIUM'} onChange={(e) => setPriority(e.target.value as Priority)}>
              {PRIORITIES.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>
          {effEstimate ? (
            <span className={`${styles.chip} ${styles.chipOn}`}>
              <span className={styles.chipMain}>
                <Clock size={13} aria-hidden /> {formatMinutes(effEstimate)}
              </span>
              <button type="button" className={styles.chipX} onClick={() => setEstimate(null)} aria-label="Bỏ ước lượng" title="Bỏ ước lượng">
                <X size={12} />
              </button>
            </span>
          ) : null}
          {shown?.recurrence && repeatKey(shown.recurrence) !== repeatOff && effDue && (
            <span className={`${styles.chip} ${styles.chipOn}`} title="Lặp lại (đọc từ câu gõ)">
              <span className={styles.chipMain}>
                <Repeat size={13} aria-hidden /> {recurrenceText(shown.recurrence)}
              </span>
              <button type="button" className={styles.chipX} onClick={() => setRepeatOff(repeatKey(shown.recurrence))} aria-label="Bỏ lặp lại" title="Bỏ lặp lại">
                <X size={12} />
              </button>
            </span>
          )}
          {/* Bật Mốc là có ô này, kể cả khi chưa có mốc nào: «＋ Thêm mốc…» thêm rồi chọn luôn (QD-82) */}
          {milestonesOn && (milestones.length > 0 || newMilestone) && (
            <label className={styles.selectChip} title="Mốc">
              <Target size={13} aria-hidden />
              <select
                aria-label="Mốc"
                value={milestoneId}
                onChange={(e) => {
                  if (e.target.value === NEW_MILESTONE) newMilestone?.((m) => setMilestoneId(m.id));
                  else setMilestoneId(e.target.value);
                }}
              >
                <option value="">Không thuộc mốc</option>
                {milestones.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
                {newMilestone && <option value={NEW_MILESTONE}>＋ Thêm mốc…</option>}
              </select>
            </label>
          )}
        </div>
      )}

      {colSummary && <div className={styles.colMeta}>{colSummary}</div>}

      {lastAdded && variant !== 'dialog' && (
        <div className={styles.added} role="status">
          Đã thêm «{lastAdded.title}»
          <button type="button" className={styles.link} onMouseDown={keepFocus} onClick={() => opener.openItem(lastAdded.id)}>
            Mở
          </button>
        </div>
      )}

      {variant === 'dialog' && (
        <div className={styles.actions}>
          <button type="button" className={styles.cancel} onClick={onCancel}>
            Huỷ
          </button>
          <button type="button" className={styles.submit} onClick={() => void submit()} disabled={!text.trim() || busy}>
            {busy ? 'Đang thêm…' : 'Thêm ↵'}
          </button>
        </div>
      )}
    </div>
  );
}
