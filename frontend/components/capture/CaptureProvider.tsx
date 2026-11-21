'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Dialog, useToast } from '@/components/ui';
import { useCreateObject } from '@/hooks/useObjects';
import { uploadAttachment } from '@/lib/extras-api';
import { useScope } from '@/lib/scope-context';
import { spaceUrl } from '@/lib/space-url';
import { useItemOpener } from '@/components/objects/ItemOpener';
import { quickAddPreview, type QuickAddParsed } from '@/lib/planning-api';
import { isoToLocalInput, localInputToIso } from '@/lib/datetime';
import type { ObjectKind, ObjectType, Priority, TaskStatus } from '@/lib/objects-api';
import styles from './Capture.module.css';
import DateTimeInput from '@/components/ui/DateTimeInput';

export interface CaptureOptions {
  type?: ObjectType;
  spaceId?: string;
  /** Thêm như một Mốc (chỉ có tác dụng với việc). */
  kind?: ObjectKind;
  /** Điền sẵn ô gõ (ví dụ "Nộp chương 2 thứ 6 17h"). */
  text?: string;
  /** Hạn (ISO) điền sẵn, ví dụ khi bấm "+" ở một ngày trên Lịch. */
  dueDate?: string;
  /** Trạng thái của việc mới, ví dụ khi bấm "+" ở một cột của Bảng. */
  status?: TaskStatus;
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
 * (ngày, giờ, ưu tiên, ước lượng) thành các ô điền sẵn mà người dùng chỉnh được.
 */
export function CaptureProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<CaptureOptions | null>(null);
  const scope = useScope();
  const toast = useToast();
  // Chỉ thêm được bên trong một Không gian; ở ngoài chỉ tạo Không gian (plan/12 7.3). Đã bỏ phím tắt C (7.8).
  const open = useCallback(
    (opts?: CaptureOptions) => {
      if (!opts?.spaceId && !scope.spaceId) {
        toast.info('Vào một Không gian để thêm');
        return;
      }
      setState(opts ?? {});
    },
    [scope.spaceId, toast],
  );
  const api = useMemo(() => ({ open }), [open]);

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
  const scope = useScope();
  const opener = useItemOpener();
  const create = useCreateObject();
  const [type, setType] = useState<ObjectType>(initial.type ?? 'TASK');
  const [text, setText] = useState(initial.text ?? '');
  // Mục luôn vào Không gian đang đứng (hoặc Không gian truyền vào); muốn đổi thì «Chuyển sang…» trong khung chi tiết
  const spaceId = initial.spaceId ?? scope.spaceId ?? '';
  const target = scope.spaces.find((s) => s.id === spaceId);
  const [due, setDue] = useState(isoToLocalInput(initial.dueDate));
  const [priority, setPriority] = useState<Priority | ''>('');
  const [estimate, setEstimate] = useState('');
  const [endAt, setEndAt] = useState('');
  const [url, setUrl] = useState('');
  // Tài liệu: tệp chọn từ máy, được đính kèm ngay sau khi tạo
  const [file, setFile] = useState<File | null>(null);
  const [desc, setDesc] = useState('');
  const [more, setMore] = useState(false);
  const [parsed, setParsed] = useState<QuickAddParsed | null>(null);
  // Ô nào người dùng đã tự chỉnh thì không bị phân tích ghi đè nữa
  const touched = useRef({ due: !!initial.dueDate, priority: false, estimate: false });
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
    initial.kind === 'MILESTONE' && type === 'TASK'
      ? initial.kind
      : undefined;
  // Tài liệu có tệp mà chưa gõ tên thì lấy tên tệp (bỏ đuôi)
  const fileTitle = type === 'REFERENCE' && file ? file.name.replace(/\.[^.]+$/, '').slice(0, 255) : '';
  const title = type === 'TASK' && parsed?.title ? parsed.title : text.trim() || fileTitle;
  const needsStart = type === 'EVENT';
  const canSave = !!title && !!spaceId && (!needsStart || !!due);

  const save = async () => {
    if (!canSave || create.isPending) return;
    try {
      const dueIso = localInputToIso(due) ?? undefined;
      const created = await create.mutateAsync({
        type,
        title,
        ...(desc.trim() && { description: desc.trim() }),
        spaceId,
        ...(kind && { kind }),
        ...(type === 'TASK' && dueIso && { dueDate: dueIso }),
        ...(type === 'TASK' && priority && { priority }),
        ...(type === 'TASK' && initial.status && { status: initial.status }),
        ...(type === 'TASK' && estimate && Number(estimate) > 0 && { estimatedMinutes: Number(estimate) }),
        ...(type === 'EVENT' && dueIso && { startAt: dueIso }),
        ...(type === 'EVENT' && endAt && { endAt: localInputToIso(endAt) ?? undefined }),
        ...(type === 'REFERENCE' && url.trim() && { url: url.trim() }),
      });
      let uploadFailed = false;
      if (type === 'REFERENCE' && file) {
        try {
          await uploadAttachment(created.id, file);
        } catch {
          uploadFailed = true;
        }
      }
      onClose();
      if (uploadFailed) toast.error('Đã tạo tài liệu nhưng chưa tải được tệp. Mở tài liệu để đính kèm lại.');
      // Ghi chú mở trang riêng; việc, sự kiện, tài liệu mở khung chi tiết ngay tại trang đang đứng (không rời Không gian)
      const notePath = spaceUrl(spaceId, `/notes/${created.id}`);
      toast.success(`Đã thêm «${created.title}»`, {
        secondary: { label: 'Mở', onClick: () => (created.type === 'NOTE' ? router.push(notePath) : opener.openItem(created.id)) },
      });
      if (created.type === 'NOTE') router.push(notePath);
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
        {target && (
          <p className={styles.target}>
            Thêm vào <strong>{target.icon} {target.name}</strong>
          </p>
        )}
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
            <>
              <label className={`${styles.field} ${styles.wide}`}>
                <span>Đường dẫn (YouTube, bài viết…)</span>
                <input type="url" value={url} placeholder="https://… (không bắt buộc)" onChange={(e) => setUrl(e.target.value)} />
              </label>
              <label className={`${styles.field} ${styles.wide}`}>
                <span>Hoặc tải tệp lên (PDF, Word, ảnh…)</span>
                <input type="file" aria-label="Tệp tài liệu" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
              </label>
            </>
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
          <p className={styles.hint}>Sẽ được thêm như một Mốc.</p>
        )}
        {type === 'TASK' && (
          <p className={styles.hint}>
            Gõ tự nhiên: «thứ 6 17h», «mai», «!cao», «~2h» — hệ thống tự điền các ô trên, bạn chỉnh lại được.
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
