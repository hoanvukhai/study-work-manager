'use client';

import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Dialog, useToast } from '@/components/ui';
import { useScope } from '@/lib/scope-context';
import { spaceUrl } from '@/lib/space-url';
import { dayToIso, localDateKey } from '@/lib/datetime';
import { useItemOpener } from '@/components/objects/ItemOpener';
import type { AppObject, ObjectKind, ObjectType, TaskStatus } from '@/lib/objects-api';
import TaskAdd from './TaskAdd';
import { EventAdd, MilestoneAdd, NoteQuickAdd, LinkNoteAdd } from './AddForms';
import styles from './Capture.module.css';

/** Loại thêm được ở hộp thêm. Bộ thẻ tạo ở tab «Bộ thẻ» của khu Học tập (QD-66). */
export type CaptureType = Exclude<ObjectType, 'DECK'>;

export interface CaptureOptions {
  type?: CaptureType;
  spaceId?: string;
  /** Thêm một Mốc (với type TASK). */
  kind?: ObjectKind;
  /** Chữ điền sẵn. */
  text?: string;
  /** Hạn điền sẵn của việc (ISO). */
  dueDate?: string;
  /** Trạng thái của việc mới. */
  status?: TaskStatus;
  /** Ngày 'YYYY-MM-DD' điền sẵn, ví dụ ngày vừa bấm trên Lịch. */
  date?: string;
  /** Giờ 'HH:mm' điền sẵn: khoảng giờ vừa bấm hoặc kéo chọn trên lưới giờ của Lịch (QD-64). */
  startTime?: string;
  endTime?: string;
  /** Bấm ở hàng «Cả ngày» của Lịch: sự kiện cả ngày. */
  allDay?: boolean;
  /** Mở từ Lịch: hộp có hai lựa chọn «Sự kiện» và «Việc có hạn». */
  fromCalendar?: boolean;
  /** Gọi sau khi thêm xong, vd «＋ Thêm mốc…» trong ô chọn mốc: gắn luôn việc vào mốc vừa tạo (QD-82). */
  onCreated?: (created: AppObject) => void;
}

interface CaptureApi {
  /** «Thêm nhanh» (thanh trên, nút ＋ giữa thanh dưới điện thoại): chọn được loại, mặc định loại của khu đang đứng. */
  quick: (opts?: CaptureOptions) => void;
  /**
   * Cách thêm riêng của một loại: Việc, Mốc, Sự kiện, Ghi chú từ liên kết mở hộp riêng (không chọn loại);
   * Ghi chú mở thẳng trang viết mới. Không truyền loại thì như «Thêm nhanh».
   */
  open: (opts?: CaptureOptions) => void;
}
const Ctx = createContext<CaptureApi | null>(null);

export function useCapture(): CaptureApi {
  const c = useContext(Ctx);
  if (!c) throw new Error('useCapture phải nằm trong CaptureProvider');
  return c;
}

/** Như `useCapture` nhưng trả về null khi không nằm trong CaptureProvider (khung chỉnh sửa dùng ở nhiều nơi). */
export function useCaptureOptional(): CaptureApi | null {
  return useContext(Ctx);
}

const TYPES: { value: CaptureType; label: string }[] = [
  { value: 'TASK', label: 'Việc' },
  { value: 'NOTE', label: 'Ghi chú' },
  { value: 'EVENT', label: 'Sự kiện' },
  // «Liên kết»: ghi chú có nguồn (QD-61, Thư viện gộp vào Ghi chú); giữ mã REFERENCE của hộp thêm
  { value: 'REFERENCE', label: 'Liên kết' },
];

/** Khu chứa từng loại: để báo «Đã thêm vào …» khi mục nằm ở khu khác chỗ đang đứng. */
const KHU_OF: Record<ObjectType, { label: string; path: string }> = {
  TASK: { label: 'Công việc', path: '/tasks' },
  NOTE: { label: 'Ghi chú', path: '/notes' },
  EVENT: { label: 'Thời gian', path: '/calendar' },
  REFERENCE: { label: 'Ghi chú', path: '/notes' },
  DECK: { label: 'Học tập', path: '/review' },
};

/** Loại mặc định của Thêm nhanh theo khu đang đứng (trang một ghi chú thì là Việc: đang đọc mà nhớ ra việc cần làm). */
export function typeForPath(pathname: string): CaptureType {
  if (pathname === '/notes') return 'NOTE';
  if (pathname === '/calendar' || pathname.startsWith('/calendar/')) return 'EVENT';
  return 'TASK';
}

interface DialogState {
  mode: 'quick' | 'single';
  opts: CaptureOptions & { spaceId: string };
  seq: number;
}

/**
 * Thêm theo khu (plan/12 «Thêm theo khu», 21/11): mỗi loại có một cách thêm riêng, thêm ở khu nào ra loại của khu đó.
 * «Thêm nhanh» là chỗ duy nhất chọn được loại. Chỉ thêm được bên trong một Không gian và không phải người chỉ xem.
 */
export function CaptureProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<DialogState | null>(null);
  const scope = useScope();
  const toast = useToast();
  const router = useRouter();
  const pathname = usePathname();

  const target = useCallback(
    (opts?: CaptureOptions): string | null => {
      const sid = opts?.spaceId ?? scope.spaceId;
      if (!sid) {
        toast.info('Vào một Không gian để thêm');
        return null;
      }
      return sid;
    },
    [scope.spaceId, toast],
  );

  const quick = useCallback(
    (opts?: CaptureOptions) => {
      const sid = target(opts);
      if (!sid) return;
      setState({ mode: 'quick', opts: { ...opts, spaceId: sid, type: opts?.type ?? typeForPath(pathname) }, seq: Date.now() });
    },
    [target, pathname],
  );

  const open = useCallback(
    (opts?: CaptureOptions) => {
      if (!opts?.type) return quick(opts);
      const sid = target(opts);
      if (!sid) return;
      if (opts.type === 'NOTE') {
        router.push(spaceUrl(sid, '/notes/new'));
        return;
      }
      setState({ mode: 'single', opts: { ...opts, spaceId: sid }, seq: Date.now() });
    },
    [quick, target, router],
  );

  const api = useMemo(() => ({ quick, open }), [quick, open]);

  return (
    <Ctx.Provider value={api}>
      {children}
      {state && <AddDialog key={state.seq} mode={state.mode} initial={state.opts} onClose={() => setState(null)} />}
    </Ctx.Provider>
  );
}

function AddDialog({ mode, initial, onClose }: { mode: 'quick' | 'single'; initial: CaptureOptions & { spaceId: string }; onClose: () => void }) {
  const scope = useScope();
  const toast = useToast();
  const opener = useItemOpener();
  const pathname = usePathname();
  const spaceId = initial.spaceId;
  const space = scope.spaces.find((s) => s.id === spaceId);
  const [type, setType] = useState<CaptureType>(initial.type ?? 'TASK');
  const [calTab, setCalTab] = useState<'EVENT' | 'TASK'>(initial.type === 'TASK' ? 'TASK' : 'EVENT');
  const [draft, setDraft] = useState(initial.text ?? '');
  const milestone = mode === 'single' && initial.kind === 'MILESTONE';

  const form: 'TASK' | 'MILESTONE' | 'NOTE' | 'EVENT' | 'REFERENCE' =
    mode === 'quick' ? type : milestone ? 'MILESTONE' : initial.fromCalendar ? calTab : (initial.type ?? 'TASK');

  const added = (created: AppObject) => {
    onClose();
    initial.onCreated?.(created);
    const khu = KHU_OF[created.type];
    const here = pathname === khu.path || pathname.startsWith(`${khu.path}/`);
    toast.success(here ? `Đã thêm «${created.title}»` : `Đã thêm vào ${created.kind === 'MILESTONE' ? 'Mốc' : khu.label}`, {
      secondary: { label: 'Mở', onClick: () => opener.openItem(created.id) },
    });
  };

  const title =
    mode === 'quick'
      ? 'Thêm nhanh'
      : milestone
        ? 'Mốc mới'
        : initial.fromCalendar
          ? 'Thêm vào lịch'
          : form === 'EVENT'
            ? 'Sự kiện mới'
            : form === 'REFERENCE'
              ? 'Ghi chú từ liên kết'
              : 'Việc mới';
  const common = { spaceId, initialText: draft, onTextChange: setDraft };
  // Từ Lịch, «Việc có hạn» lấy ngày vừa bấm (không bấm ngày nào thì hôm nay) làm hạn: chỉ có ngày, hoặc đúng giờ nếu bấm ô giờ
  const calendarDue = initial.fromCalendar ? (dayToIso(initial.date ?? localDateKey(new Date()), initial.startTime) ?? undefined) : undefined;

  return (
    <Dialog open onClose={onClose} maxWidth={580} title={title} description={space ? `Vào ${space.icon} ${space.name}` : undefined}>
      {mode === 'quick' && (
        <div className={styles.types} role="tablist" aria-label="Loại mục">
          {TYPES.map((t) => (
            <button key={t.value} type="button" role="tab" aria-selected={t.value === type} className={t.value === type ? styles.typeOn : ''} onClick={() => setType(t.value)}>
              {t.label}
            </button>
          ))}
        </div>
      )}
      {mode === 'single' && initial.fromCalendar && (
        <div className={styles.types} role="tablist" aria-label="Thêm vào lịch">
          {(
            [
              ['EVENT', 'Sự kiện'],
              ['TASK', 'Việc có hạn'],
            ] as const
          ).map(([v, label]) => (
            <button key={v} type="button" role="tab" aria-selected={calTab === v} className={calTab === v ? styles.typeOn : ''} onClick={() => setCalTab(v)}>
              {label}
            </button>
          ))}
        </div>
      )}
      {mode === 'single' && initial.fromCalendar && (
        // Việc có hạn là một việc bình thường (hiện cả ở Công việc); sự kiện chỉ ở lịch (QD-64)
        <p className={styles.hint} style={{ margin: '0 0 8px' }}>
          {calTab === 'TASK'
            ? 'Việc có hạn là một việc bình thường: hiện cả ở Công việc, tick xong ở đâu cũng được.'
            : 'Sự kiện diễn ra trong một khoảng giờ (giờ học, buổi họp, lịch thi): chỉ hiện ở lịch, nối được với ghi chú.'}
        </p>
      )}

      {form === 'TASK' && (
        <TaskAdd
          key="task"
          variant="dialog"
          {...common}
          status={initial.status}
          defaultDue={initial.dueDate ?? calendarDue}
          autoFocus
          onAdded={added}
          onCancel={onClose}
        />
      )}
      {form === 'MILESTONE' && <MilestoneAdd key="milestone" {...common} onAdded={added} onCancel={onClose} />}
      {form === 'NOTE' && <NoteQuickAdd key="note" {...common} onDone={onClose} />}
      {form === 'EVENT' && (
        <EventAdd key="event" {...common} date={initial.date} startTime={initial.startTime} endTime={initial.endTime} allDay={initial.allDay} onAdded={added} onCancel={onClose} />
      )}
      {form === 'REFERENCE' && <LinkNoteAdd key="link-note" {...common} onAdded={added} onCancel={onClose} />}
    </Dialog>
  );
}
