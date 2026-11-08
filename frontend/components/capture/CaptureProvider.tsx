'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Dialog, useToast } from '@/components/ui';
import { useCreateObject } from '@/hooks/useObjects';
import { useSpaces } from '@/hooks/useSpaces';
import { useCourses } from '@/hooks/useCourses';
import { useScope } from '@/lib/scope-context';
import { quickAddPreview, type QuickAddParsed } from '@/lib/planning-api';
import { isoToLocalInput, localInputToIso } from '@/lib/datetime';
import type { ObjectKind, ObjectType, Priority } from '@/lib/objects-api';
import styles from './Capture.module.css';
import DateTimeInput from '@/components/ui/DateTimeInput';

export interface CaptureOptions {
  type?: ObjectType;
  spaceId?: string;
  /** Môn học điền sẵn (phải thuộc Không gian đã chọn). */
  courseId?: string;
  /** Thêm như một Mốc, mục Cần học hoặc Lịch thi (chỉ có tác dụng với đúng loại mục). */
  kind?: ObjectKind;
  /** Điền sẵn ô gõ (ví dụ "Nộp chương 2 thứ 6 17h"). */
  text?: string;
  /** Hạn (ISO) điền sẵn, ví dụ khi bấm "+" ở một ngày trên Lịch. */
  dueDate?: string;
}

interface CaptureApi {
  open: (opts?: CaptureOptions) => void;
}
const Ctx = createContext<CaptureApi | null>(null);

export function useCapture(): CaptureApi {
  const c = useContext(Ctx);
  if (!c) throw new Error('useCapture phải nằm trong CaptureProvider');
  return c;
}

const TYPES: { value: ObjectType; label: string; icon: string; placeholder: string }[] = [
  { value: 'TASK', label: 'Việc', icon: '', placeholder: 'Gõ như nói: Nộp chương 2 thứ 6 17h' },
  { value: 'NOTE', label: 'Ghi chú', icon: '', placeholder: 'Tiêu đề ghi chú' },
  { value: 'EVENT', label: 'Sự kiện', icon: '', placeholder: 'Tên sự kiện: Họp nhóm' },
  { value: 'REFERENCE', label: 'Tài liệu', icon: '', placeholder: 'Tên tài liệu' },
];
const PRIORITIES: { value: Priority; label: string }[] = [
  { value: 'LOW', label: 'Thấp' },
  { value: 'MEDIUM', label: 'Trung bình' },
  { value: 'HIGH', label: 'Cao' },
  { value: 'URGENT', label: 'Khẩn cấp' },
];

/**
 * "＋ Thêm" — MỘT lối duy nhất để tạo mục (spec/09 §6). Với Việc, câu gõ thường được máy chủ phân tích
 * (ngày, giờ, Không gian, ưu tiên, ước lượng) thành các ô điền sẵn mà người dùng chỉnh được.
 */
export function CaptureProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<CaptureOptions | null>(null);
  const open = useCallback((opts?: CaptureOptions) => setState(opts ?? {}), []);
  const api = useMemo(() => ({ open }), [open]);

  // Phím tắt C (không khi đang gõ chữ hoặc có hộp thoại mở)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'c' || e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag) || (e.target as HTMLElement)?.isContentEditable) return;
      if (document.querySelector('[role="dialog"],[role="alertdialog"]')) return;
      e.preventDefault();
      setState({});
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <Ctx.Provider value={api}>
      {children}
      {state && <CaptureDialog key={JSON.stringify(state)} initial={state} onClose={() => setState(null)} />}
    </Ctx.Provider>
  );
}

function CaptureDialog({ initial, onClose }: { initial: CaptureOptions; onClose: () => void }) {
  const toast = useToast();
  const router = useRouter();
  const { data: spaces = [] } = useSpaces();
  const scope = useScope();
  const create = useCreateObject();
  const [type, setType] = useState<ObjectType>(initial.type ?? 'TASK');
  const [text, setText] = useState(initial.text ?? '');
  // Mặc định theo phạm vi đang xem (spec/10 §7.7); đổi được
  const [spaceId, setSpaceId] = useState(initial.spaceId ?? scope.spaceId ?? '');
  const [courseId, setCourseId] = useState(initial.courseId ?? (initial.spaceId && initial.spaceId !== scope.spaceId ? '' : (scope.courseId ?? '')));
  const { data: courses = [] } = useCourses(spaceId || undefined, false, !!spaceId);
  const [due, setDue] = useState(isoToLocalInput(initial.dueDate));
  const [priority, setPriority] = useState<Priority | ''>('');
  const [estimate, setEstimate] = useState('');
  const [endAt, setEndAt] = useState('');
  const [url, setUrl] = useState('');
  const [desc, setDesc] = useState('');
  const [more, setMore] = useState(false);
  const [parsed, setParsed] = useState<QuickAddParsed | null>(null);
  // Ô nào người dùng đã tự chỉnh thì không bị phân tích ghi đè nữa
  const touched = useRef({ due: !!initial.dueDate, space: !!initial.spaceId || !!scope.spaceId, priority: false, estimate: false });
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Phân tích câu thường (chỉ với Việc), chờ 300ms sau khi ngừng gõ
  useEffect(() => {
    if (type !== 'TASK' || !text.trim()) {
      setParsed(null);
      return;
    }
    let cancelled = false;
    const t = setTimeout(() => {
      quickAddPreview(text)
        .then((p) => {
          if (cancelled) return;
          setParsed(p);
          if (!touched.current.due) setDue(isoToLocalInput(p.dueDate));
          if (!touched.current.space && p.spaceId) setSpaceId(p.spaceId);
          if (!touched.current.priority && p.priority) setPriority(p.priority);
          if (!touched.current.estimate && p.estimatedMinutes) setEstimate(String(p.estimatedMinutes));
        })
        .catch(() => undefined);
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [text, type]);

  const kind = initial.kind &&
    (((initial.kind === 'LEARNING' || initial.kind === 'MILESTONE') && type === 'TASK') || (initial.kind === 'EXAM' && type === 'EVENT'))
      ? initial.kind
      : undefined;
  const validCourse = courseId && courses.some((c) => c.id === courseId) ? courseId : '';
  const title = type === 'TASK' && parsed?.title ? parsed.title : text.trim();
  const needsUrl = type === 'REFERENCE';
  const needsStart = type === 'EVENT';
  const canSave = !!title && (!needsUrl || !!url.trim()) && (!needsStart || !!due);

  const save = async () => {
    if (!canSave || create.isPending) return;
    try {
      const dueIso = localInputToIso(due) ?? undefined;
      const created = await create.mutateAsync({
        type,
        title,
        ...(desc.trim() && { description: desc.trim() }),
        ...(spaceId && { spaceId }),
        ...(validCourse && { courseId: validCourse }),
        ...(kind && { kind }),
        ...(type === 'TASK' && dueIso && { dueDate: dueIso }),
        ...(type === 'TASK' && priority && { priority }),
        ...(type === 'TASK' && estimate && Number(estimate) > 0 && { estimatedMinutes: Number(estimate) }),
        ...(type === 'EVENT' && dueIso && { startAt: dueIso }),
        ...(type === 'EVENT' && endAt && { endAt: localInputToIso(endAt) ?? undefined }),
        ...(type === 'REFERENCE' && { url: url.trim() }),
      });
      onClose();
      toast.success(`Đã thêm «${created.title}»`, {
        secondary: { label: 'Mở', onClick: () => router.push(created.type === 'NOTE' ? `/notes/${created.id}` : `/?open=${created.id}`) },
      });
      if (created.type === 'NOTE') router.push(`/notes/${created.id}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Không thêm được');
    }
  };

  const cur = TYPES.find((t) => t.value === type)!;
  return (
    <Dialog
      open
      onClose={onClose}
      maxWidth={600}
      footer={
        <div className={styles.footer}>
          <button type="button" className={styles.moreBtn} onClick={() => setMore((m) => !m)}>
            {more ? '− Ẩn bớt' : '＋ Mô tả, ước lượng…'}
          </button>
          <span className={styles.grow} />
          <button type="button" className={styles.cancel} onClick={onClose}>
            Huỷ
          </button>
          <button type="button" className={styles.submit} onClick={save} disabled={!canSave || create.isPending}>
            {create.isPending ? 'Đang thêm…' : 'Thêm ↵'}
          </button>
        </div>
      }
    >
      <div className={styles.body}>
        <div className={styles.types} role="tablist" aria-label="Loại mục">
          {TYPES.map((t) => (
            <button key={t.value} type="button" role="tab" aria-selected={t.value === type} className={t.value === type ? styles.typeOn : ''} onClick={() => setType(t.value)}>
              <span aria-hidden>{t.icon}</span> {t.label}
            </button>
          ))}
        </div>
        <input
          ref={inputRef}
          className={styles.input}
          value={text}
          placeholder={cur.placeholder}
          aria-label="Nội dung cần thêm"
          maxLength={255}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
              e.preventDefault();
              void save();
            }
          }}
        />

        <div className={styles.fields}>
          {(type === 'TASK' || type === 'EVENT') && (
            <label className={styles.field}>
              <span>{type === 'EVENT' ? 'Bắt đầu' : 'Hạn'}</span>
              <DateTimeInput
                aria-label={type === 'EVENT' ? 'Bắt đầu' : 'Hạn'}
                value={due}
                onChange={(v) => {
                  touched.current.due = true;
                  setDue(v);
                }}
              />
            </label>
          )}
          {type === 'EVENT' && (
            <label className={styles.field}>
              <span>Kết thúc</span>
              <DateTimeInput value={endAt} onChange={setEndAt} />
            </label>
          )}
          {type === 'REFERENCE' && (
            <label className={`${styles.field} ${styles.wide}`}>
              <span>Đường dẫn</span>
              <input type="url" value={url} placeholder="https://…" onChange={(e) => setUrl(e.target.value)} />
            </label>
          )}
          <label className={styles.field}>
            <span>Không gian</span>
            <select
              value={spaceId}
              onChange={(e) => {
                touched.current.space = true;
                setSpaceId(e.target.value);
              }}
            >
              <option value="">Chưa xếp</option>
              {spaces
                .filter((s) => !s.role || s.role !== 'VIEWER')
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.icon} {s.name}
                  </option>
                ))}
            </select>
          </label>
          {courses.length > 0 && (
            <label className={styles.field}>
              <span>Môn học</span>
              <select value={validCourse} onChange={(e) => setCourseId(e.target.value)} aria-label="Môn học">
                <option value="">Không thuộc môn nào</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {type === 'TASK' && (
            <label className={styles.field}>
              <span>Ưu tiên</span>
              <select
                value={priority}
                onChange={(e) => {
                  touched.current.priority = true;
                  setPriority(e.target.value as Priority | '');
                }}
              >
                <option value="">Trung bình</option>
                {PRIORITIES.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        {kind && (
          <p className={styles.hint}>Sẽ được thêm như {kind === 'MILESTONE' ? 'một Mốc' : kind === 'LEARNING' ? 'một mục Cần học' : 'một Lịch thi'}.</p>
        )}
        {type === 'TASK' && (
          <p className={styles.hint}>
            Gõ tự nhiên: «thứ 6 17h», «mai», «!cao», «~2h», «@Đồ_án» — hệ thống tự điền các ô trên, bạn chỉnh lại được.
            {parsed && parsed.title && parsed.title !== text.trim() && (
              <>
                {' '}
                Tiêu đề sẽ là <strong>{parsed.title}</strong>.
              </>
            )}
          </p>
        )}

        {more && (
          <div className={styles.more}>
            {type === 'TASK' && (
              <label className={styles.field}>
                <span>Ước lượng (phút)</span>
                <input
                  type="number"
                  min={1}
                  max={10080}
                  value={estimate}
                  onChange={(e) => {
                    touched.current.estimate = true;
                    setEstimate(e.target.value);
                  }}
                />
              </label>
            )}
            <label className={`${styles.field} ${styles.wide}`}>
              <span>Mô tả</span>
              <textarea value={desc} rows={3} onChange={(e) => setDesc(e.target.value)} />
            </label>
          </div>
        )}
      </div>
    </Dialog>
  );
}
