'use client';

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Flag, Maximize2, Minus, Plus, Repeat } from 'lucide-react';
import PopMenu, { type PopMenuItem } from '@/components/ui/PopMenu';
import type { AppObject, TaskStatus } from '@/lib/objects-api';
import { recurrenceText } from '@/lib/recurrence-text';
import TaskAdd from '@/components/capture/TaskAdd';
import StepsChip from '@/components/tasks/StepsChip';
import { useToast } from '@/components/ui/Toast';
import { useColumnMutations } from '@/hooks/useColumns';
import { countSteps } from '@/lib/steps';
import { daysFromToday, formatDue } from '@/lib/datetime';
import { findMatchedStepSummary, renderHighlightedText } from '@/lib/highlight-match';
import { ADDABLE_GROUPS, columnOf, GROUP_LABEL, GROUP_ORDER, MAX_PROGRESS_COLUMNS, type TaskColumn } from '@/lib/columns-api';
import styles from './KanbanBoard.module.css';

/** Một chỗ trên Bảng: cột (nhóm trạng thái và cột tự đặt) và hai thẻ kề trên, dưới. */
export interface BoardPlace {
  status: TaskStatus;
  columnId?: string;
  beforeId?: string;
  afterId?: string;
}

interface Props {
  tasks: AppObject[];
  /** Cột trạng thái của Không gian (QD-49), theo thứ tự hiển thị. */
  columns: TaskColumn[];
  /** Đổi cột và/hoặc vị trí trong cột (thẻ phía trên/dưới chỗ thả); `from` là chỗ cũ để hoàn tác. */
  onMove: (p: { taskId: string; column: TaskColumn; beforeId?: string; afterId?: string; from: BoardPlace }) => Promise<unknown>;
  onTaskDeleted?: (task: AppObject) => void;
  onCopyTask?: (task: AppObject) => void;
  /** Không gian đang xem: có thì thêm việc ngay trong cột và sửa các cột Đang làm ngay trên Bảng. */
  spaceId?: string;
  onSelectTask?: (task: AppObject) => void;
  showCancelled?: boolean;
  /** Từ khoá tìm kiếm trên Bảng: làm mờ thẻ không khớp, phát sáng thẻ khớp và tự lướt Camera tới `focusedTaskId`. */
  searchQuery?: string;
  matchedIds?: Set<string>;
  focusedTaskId?: string | null;
  focusSignal?: number;
}

const DONE_PREVIEW = 10;
const MIN_ZOOM = 0.38;
const MAX_ZOOM = 1.35;
const ZOOM_STEP = 0.1;
const PAD_X = 28;
const PAD_Y = 22;

const clampNum = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

const PRIORITY: Partial<Record<string, { label: string; cls: string }>> = {
  URGENT: { label: 'Khẩn cấp', cls: styles.chipRed },
  HIGH: { label: 'Cao', cls: styles.chipWarn },
};

const clean = (v: string) => v.replace(/\s+/g, ' ').trim();

function dueChip(task: AppObject): { text: string; cls: string } | null {
  if (!task.dueDate) return null;
  const n = daysFromToday(task.dueDate);
  if (n === null) return null;
  const date = formatDue(task.dueDate, false);
  if (task.status === 'DONE' || task.status === 'CANCELLED') return { text: date, cls: '' };
  if (n < 0) return { text: `Quá hạn ${-n} ngày`, cls: styles.chipRed };
  if (n === 0) return { text: 'Hôm nay', cls: styles.chipWarn };
  if (n === 1) return { text: 'Mai', cls: styles.chipWarn };
  return { text: date, cls: '' };
}

/** Đầu cột: chấm màu nhóm, tên, số việc; cột Đang làm có ⋯ (Đổi tên, Sang trái, Sang phải, Xoá cột). */
function ColumnHead({
  col,
  count,
  sub,
  manage,
  index,
  total,
  onRename,
  onShift,
  onDelete,
}: {
  col: TaskColumn;
  count: number;
  sub: boolean;
  manage: boolean;
  index: number;
  total: number;
  onRename: (name: string) => void;
  onShift: (dir: -1 | 1) => void;
  onDelete: () => void;
}) {
  const [renaming, setRenaming] = useState(false);
  const [draft, setDraft] = useState(col.name);
  const discard = useRef(false);
  const start = () => {
    setDraft(col.name);
    setRenaming(true);
  };
  return (
    <div className={`${styles.colHead} ${sub ? styles.colHeadSub : ''}`}>
      {!sub && <span className={`${styles.dot} ${styles[`dot${col.group}`]}`} aria-hidden="true" />}
      {renaming ? (
        <input
          className={styles.renameInput}
          value={draft}
          maxLength={40}
          autoFocus
          aria-label={`Tên cột ${col.name}`}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => {
            setRenaming(false);
            if (discard.current) {
              discard.current = false;
              return;
            }
            const name = clean(draft);
            if (name && name !== col.name) onRename(name);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
              e.preventDefault();
              e.currentTarget.blur();
            } else if (e.key === 'Escape') {
              e.stopPropagation();
              discard.current = true;
              e.currentTarget.blur();
            }
          }}
        />
      ) : (
        <h3 className={styles.colTitle} title={col.name} onDoubleClick={manage ? start : undefined}>
          {col.name}
        </h3>
      )}
      <span className={`${styles.count} ${styles[`count${col.group}`] ?? ''}`}>{count}</span>
      {manage && !renaming && (
        <PopMenu
          label={`Thao tác với cột ${col.name}`}
          className={styles.headMenuBtn}
          items={[
            { label: 'Đổi tên', onSelect: start },
            { label: 'Sang trái', onSelect: () => onShift(-1), disabled: index === 0 },
            { label: 'Sang phải', onSelect: () => onShift(1), disabled: index === total - 1 },
            { label: 'Xoá cột', onSelect: onDelete, danger: true, disabled: total <= 1, dividerBefore: true },
          ]}
        />
      )}
    </div>
  );
}

/** Ô «＋ Thêm cột» cuối nhóm Đang làm: rộng rãi, rõ chữ, không bị kéo dài thành dải hẹp dọc. */
function AddColumn({ full, onAdd }: { full: boolean; onAdd: (name: string) => Promise<boolean> }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const discard = useRef(false);
  if (!open) {
    return (
      <button
        type="button"
        className={styles.addCol}
        aria-label="Thêm cột vào nhóm Đang làm"
        title={full ? `Nhóm Đang làm đã đủ ${MAX_PROGRESS_COLUMNS} cột` : 'Thêm trạng thái mới vào nhóm Đang làm'}
        disabled={full}
        onClick={() => setOpen(true)}
      >
        <Plus size={15} aria-hidden="true" />
        <span>{full ? `Đã đủ ${MAX_PROGRESS_COLUMNS} cột` : 'Thêm cột'}</span>
      </button>
    );
  }
  const submit = async (keepOpen: boolean) => {
    const name = clean(draft);
    if (!name) {
      setOpen(keepOpen);
      return;
    }
    if (await onAdd(name)) {
      setDraft('');
      setOpen(keepOpen);
    }
  };
  return (
    <div className={styles.addColOpen}>
      <input
        className={styles.renameInput}
        value={draft}
        maxLength={40}
        autoFocus
        placeholder="Tên cột…"
        aria-label="Tên cột mới"
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          if (discard.current) {
            discard.current = false;
            setDraft('');
            setOpen(false);
            return;
          }
          void submit(false);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
            e.preventDefault();
            e.currentTarget.blur();
          } else if (e.key === 'Escape') {
            e.stopPropagation();
            discard.current = true;
            e.currentTarget.blur();
          }
        }}
      />
      <p className={styles.addColHint}>Enter để thêm · Esc để thôi</p>
    </div>
  );
}

/**
 * Mặt bàn Không gian Bảng (Spatial Kanban):
 * - Mỗi cột giữ bề rộng chuẩn cố định (không phình/co méo mó khi thêm cột hay mở ngăn phải).
 * - Nền 3 khu vực (`Cần làm` · `Đang làm` · `Xong`) trong suốt tiệp màu mặt bàn, phân ranh giới bằng viền nét đứt 3 sắc độ.
 * - Kéo chuột vào nền trống để di chuyển (Pan), chặn biên thông minh ở 2 đầu `Cần làm` ↔ `Xong`;
 *   `Ctrl + Lăn chuột` (hoặc cụm nút góc dưới phải) để thu phóng (Zoom) và căn `Vừa khung`.
 */
export default function KanbanBoard({
  tasks,
  columns,
  onMove,
  onTaskDeleted,
  onCopyTask,
  spaceId,
  onSelectTask,
  showCancelled = false,
  searchQuery = '',
  matchedIds,
  focusedTaskId,
  focusSignal = 0,
}: Props) {
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<string | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const [adding, setAdding] = useState<string | null>(null);
  const [showAllDone, setShowAllDone] = useState(false);

  // Camera state (Pan & Zoom)
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: PAD_X, y: PAD_Y });
  const [isPanning, setIsPanning] = useState(false);
  const [smoothGlide, setSmoothGlide] = useState(false);
  const [spaceHeld, setSpaceHeld] = useState(false);
  const glideTimerRef = useRef<number | null>(null);

  const viewportRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef({ x: PAD_X, y: PAD_Y, zoom: 1 });
  cameraRef.current = { x: pan.x, y: pan.y, zoom };
  const initializedRef = useRef(false);
  const panDragRef = useRef<{ startX: number; startY: number; origX: number; origY: number; active: boolean } | null>(null);
  const justTouchPannedRef = useRef(false);

  const m = useColumnMutations(spaceId ?? '');
  const toast = useToast();

  /** Kẹp biên camera để không bao giờ trôi mất đầu Cần làm (trái) hoặc đầu Xong (phải). */
  const clampCamera = useCallback((rawX: number, rawY: number, z: number) => {
    const vp = viewportRef.current;
    const world = worldRef.current;
    if (!vp || !world) return { x: rawX, y: rawY };

    const vpW = vp.clientWidth;
    const vpH = vp.clientHeight;
    const worldW = world.offsetWidth;
    const worldH = world.offsetHeight;
    if (vpW === 0 || worldW === 0) return { x: rawX, y: rawY };

    const scaledW = worldW * z;
    const scaledH = worldH * z;

    let minX: number;
    let maxX: number;
    if (scaledW + PAD_X * 2 <= vpW) {
      // Toàn bộ bảng nằm gọn trong màn hình: cho phép dịch nhẹ giữa mép trái và mép phải nhưng không bao giờ khuất cột
      minX = PAD_X;
      maxX = Math.max(PAD_X, vpW - scaledW - PAD_X);
    } else {
      // Bảng rộng hơn màn hình: dừng cứng ở đầu Cần làm (+PAD_X) và đầu Xong (vpW - scaledW - PAD_X)
      minX = vpW - scaledW - PAD_X;
      maxX = PAD_X;
    }

    let minY: number;
    let maxY: number;
    if (scaledH + PAD_Y * 2 <= vpH) {
      minY = PAD_Y;
      maxY = Math.max(PAD_Y, Math.min(PAD_Y + 36, vpH - scaledH - PAD_Y));
    } else {
      minY = vpH - scaledH - PAD_Y;
      maxY = PAD_Y;
    }

    return {
      x: Math.round(clampNum(rawX, minX, maxX)),
      y: Math.round(clampNum(rawY, minY, maxY)),
    };
  }, []);

  const applyCamera = useCallback(
    (rawX: number, rawY: number, nextZoom: number) => {
      const z = Math.round(clampNum(nextZoom, MIN_ZOOM, MAX_ZOOM) * 100) / 100;
      const nextPan = clampCamera(rawX, rawY, z);
      cameraRef.current = { x: nextPan.x, y: nextPan.y, zoom: z };
      setZoom(z);
      setPan(nextPan);
    },
    [clampCamera],
  );

  /** Căn giữa khi ít cột hoặc đặt sát đầu Cần làm khi nhiều cột lúc mới mở Bảng; tự kẹp lại khi kích thước khung đổi. */
  useLayoutEffect(() => {
    const vp = viewportRef.current;
    const world = worldRef.current;
    if (!vp || !world) return;

    const syncBounds = () => {
      const vpW = vp.clientWidth;
      const worldW = world.offsetWidth;
      if (vpW === 0 || worldW === 0) return;

      if (!initializedRef.current) {
        initializedRef.current = true;
        const startX = worldW + PAD_X * 2 <= vpW ? Math.round((vpW - worldW) / 2) : PAD_X;
        applyCamera(startX, PAD_Y, 1);
        return;
      }
      const cur = cameraRef.current;
      const clamped = clampCamera(cur.x, cur.y, cur.zoom);
      if (clamped.x !== cur.x || clamped.y !== cur.y) {
        cameraRef.current = { ...cur, x: clamped.x, y: clamped.y };
        setPan(clamped);
      }
    };

    syncBounds();
    const ro = new ResizeObserver(syncBounds);
    ro.observe(vp);
    ro.observe(world);
    return () => ro.disconnect();
  }, [applyCamera, clampCamera, columns.length]);

  useEffect(
    () => () => {
      if (glideTimerRef.current !== null) window.clearTimeout(glideTimerRef.current);
    },
    [],
  );

  /** Tự động lướt mượt Camera đưa thẻ đang được trỏ trong kết quả tìm kiếm vào ngay giữa khung nhìn. */
  useEffect(() => {
    if (!focusedTaskId) return;
    const raf = requestAnimationFrame(() => {
      const vp = viewportRef.current;
      const world = worldRef.current;
      if (!vp || !world) return;
      const cardEl = world.querySelector<HTMLElement>(`[data-card-id="${focusedTaskId}"]`);
      if (!cardEl) return;

      const cur = cameraRef.current;
      const worldRect = world.getBoundingClientRect();
      const cardRect = cardEl.getBoundingClientRect();
      // Toạ độ tâm thẻ trong hệ quy chiếu gốc của mặt bàn (bất biến ngay cả khi đang chạy hiệu ứng trượt)
      const wxCenter = (cardRect.left - worldRect.left + cardRect.width / 2) / cur.zoom;
      const wyCenter = (cardRect.top - worldRect.top + cardRect.height / 2) / cur.zoom;

      const targetVpX = vp.clientWidth / 2;
      const targetVpY = Math.min(vp.clientHeight * 0.42, Math.max(130, vp.clientHeight / 2));

      const rawX = targetVpX - wxCenter * cur.zoom;
      const rawY = targetVpY - wyCenter * cur.zoom;

      if (glideTimerRef.current !== null) window.clearTimeout(glideTimerRef.current);
      setSmoothGlide(true);
      applyCamera(rawX, rawY, cur.zoom);
      glideTimerRef.current = window.setTimeout(() => {
        setSmoothGlide(false);
        glideTimerRef.current = null;
      }, 300);
    });
    return () => cancelAnimationFrame(raf);
  }, [focusedTaskId, focusSignal, applyCamera]);

  /** Phím Space giữ để kéo mặt bàn ở bất kỳ đâu (khi không gõ chữ). */
  useEffect(() => {
    const isTyping = () => {
      const el = document.activeElement;
      return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || (el as HTMLElement).isContentEditable);
    };
    const onDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !isTyping()) setSpaceHeld(true);
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpaceHeld(false);
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, []);

  /** Lăn chuột để trượt dọc/ngang; Ctrl + Lăn chuột (hoặc chụm 2 ngón Trackpad) để Zoom quanh con trỏ. */
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;

    const onWheel = (e: WheelEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[role="menu"]')) return;

      e.preventDefault();
      const cur = cameraRef.current;

      if (e.ctrlKey || e.metaKey) {
        const rect = vp.getBoundingClientRect();
        const factor = Math.exp(-e.deltaY * 0.0018);
        const nextZ = Math.round(clampNum(cur.zoom * factor, MIN_ZOOM, MAX_ZOOM) * 100) / 100;
        if (nextZ === cur.zoom) return;
        const wx = (e.clientX - rect.left - cur.x) / cur.zoom;
        const wy = (e.clientY - rect.top - cur.y) / cur.zoom;
        const nextX = e.clientX - rect.left - wx * nextZ;
        const nextY = e.clientY - rect.top - wy * nextZ;
        applyCamera(nextX, nextY, nextZ);
        return;
      }

      const dx = e.shiftKey && e.deltaX === 0 ? e.deltaY : e.deltaX;
      const dy = e.shiftKey && e.deltaX === 0 ? 0 : e.deltaY;
      applyCamera(cur.x - dx, cur.y - dy, cur.zoom);
    };

    vp.addEventListener('wheel', onWheel, { passive: false });
    return () => vp.removeEventListener('wheel', onWheel);
  }, [applyCamera]);

  /** Màn hình cảm ứng (Điện thoại / Tablet): vuốt 1 ngón để kéo trượt mặt bàn, chụm 2 ngón để thu phóng quanh tâm. */
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;

    let oneFinger: { startX: number; startY: number; origX: number; origY: number; active: boolean } | null = null;
    let pinch: { startDist: number; origZoom: number; wx: number; wy: number } | null = null;

    const onTouchStart = (e: TouchEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [role="menu"], [data-no-pan]')) return;

      if (e.touches.length === 2) {
        oneFinger = null;
        const t1 = e.touches[0];
        const t2 = e.touches[1];
        const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
        if (dist < 8) return;
        const rect = vp.getBoundingClientRect();
        const mx = (t1.clientX + t2.clientX) / 2 - rect.left;
        const my = (t1.clientY + t2.clientY) / 2 - rect.top;
        const cur = cameraRef.current;
        pinch = {
          startDist: dist,
          origZoom: cur.zoom,
          wx: (mx - cur.x) / cur.zoom,
          wy: (my - cur.y) / cur.zoom,
        };
        return;
      }

      if (e.touches.length === 1) {
        pinch = null;
        const t = e.touches[0];
        const cur = cameraRef.current;
        oneFinger = { startX: t.clientX, startY: t.clientY, origX: cur.x, origY: cur.y, active: false };
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && pinch) {
        e.preventDefault();
        const t1 = e.touches[0];
        const t2 = e.touches[1];
        const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
        const rect = vp.getBoundingClientRect();
        const mx = (t1.clientX + t2.clientX) / 2 - rect.left;
        const my = (t1.clientY + t2.clientY) / 2 - rect.top;
        const nextZ = Math.round(clampNum(pinch.origZoom * (dist / pinch.startDist), MIN_ZOOM, MAX_ZOOM) * 100) / 100;
        justTouchPannedRef.current = true;
        applyCamera(mx - pinch.wx * nextZ, my - pinch.wy * nextZ, nextZ);
        return;
      }

      if (e.touches.length === 1 && oneFinger) {
        const t = e.touches[0];
        const dx = t.clientX - oneFinger.startX;
        const dy = t.clientY - oneFinger.startY;
        if (!oneFinger.active && Math.hypot(dx, dy) > 6) {
          oneFinger.active = true;
          justTouchPannedRef.current = true;
          setIsPanning(true);
        }
        if (oneFinger.active) {
          e.preventDefault();
          applyCamera(oneFinger.origX + dx, oneFinger.origY + dy, cameraRef.current.zoom);
        }
      }
    };

    const onTouchEnd = () => {
      oneFinger = null;
      pinch = null;
      setIsPanning(false);
      if (justTouchPannedRef.current) {
        window.setTimeout(() => {
          justTouchPannedRef.current = false;
        }, 80);
      }
    };

    vp.addEventListener('touchstart', onTouchStart, { passive: true });
    vp.addEventListener('touchmove', onTouchMove, { passive: false });
    vp.addEventListener('touchend', onTouchEnd);
    vp.addEventListener('touchcancel', onTouchEnd);
    return () => {
      vp.removeEventListener('touchstart', onTouchStart);
      vp.removeEventListener('touchmove', onTouchMove);
      vp.removeEventListener('touchend', onTouchEnd);
      vp.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [applyCamera]);

  /** Nhấn giữ chuột vào vùng nền trống (hoặc chuột giữa / giữ Space) để kéo trượt mặt bàn. */
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const isMiddle = e.button === 1;
    const isLeft = e.button === 0;
    if (!isLeft && !isMiddle) return;

    const target = e.target as HTMLElement;
    if (!isMiddle && !spaceHeld) {
      if (target.closest('[data-card-id], button, input, textarea, select, a, [role="menu"], [data-no-pan]')) {
        return;
      }
    }
    if (isMiddle || spaceHeld) e.preventDefault();

    const cur = cameraRef.current;
    panDragRef.current = { startX: e.clientX, startY: e.clientY, origX: cur.x, origY: cur.y, active: false };

    const onMoveDoc = (ev: MouseEvent) => {
      const st = panDragRef.current;
      if (!st) return;
      const dx = ev.clientX - st.startX;
      const dy = ev.clientY - st.startY;
      if (!st.active && Math.hypot(dx, dy) > 3) {
        st.active = true;
        setIsPanning(true);
      }
      if (st.active) {
        applyCamera(st.origX + dx, st.origY + dy, cameraRef.current.zoom);
      }
    };

    const onUpDoc = () => {
      panDragRef.current = null;
      setIsPanning(false);
      window.removeEventListener('mousemove', onMoveDoc);
      window.removeEventListener('mouseup', onUpDoc);
    };

    window.addEventListener('mousemove', onMoveDoc);
    window.addEventListener('mouseup', onUpDoc);
  };

  /** Phóng to / thu nhỏ quanh tâm khung nhìn. */
  const stepZoom = (delta: number) => {
    const vp = viewportRef.current;
    const cur = cameraRef.current;
    const nextZ = Math.round(clampNum(cur.zoom + delta, MIN_ZOOM, MAX_ZOOM) * 100) / 100;
    if (!vp || nextZ === cur.zoom) return;
    const cx = vp.clientWidth / 2;
    const cy = vp.clientHeight / 2;
    const wx = (cx - cur.x) / cur.zoom;
    const wy = (cy - cur.y) / cur.zoom;
    applyCamera(cx - wx * nextZ, cy - wy * nextZ, nextZ);
  };

  const resetZoom100 = () => {
    const vp = viewportRef.current;
    const world = worldRef.current;
    if (!vp || !world) return;
    const startX = world.offsetWidth + PAD_X * 2 <= vp.clientWidth ? Math.round((vp.clientWidth - world.offsetWidth) / 2) : PAD_X;
    applyCamera(startX, PAD_Y, 1);
  };

  /** Căn vừa khít toàn bộ chiều ngang từ đầu Cần làm tới đầu Xong trong một khung nhìn. */
  const fitBoard = () => {
    const vp = viewportRef.current;
    const world = worldRef.current;
    if (!vp || !world || world.offsetWidth === 0) return;
    const rawFit = (vp.clientWidth - PAD_X * 2) / world.offsetWidth;
    const z = clampNum(Math.floor(rawFit * 100) / 100, MIN_ZOOM, 1);
    const scaledW = world.offsetWidth * z;
    const nextX = scaledW + PAD_X * 2 <= vp.clientWidth ? Math.round((vp.clientWidth - scaledW) / 2) : PAD_X;
    applyCamera(nextX, PAD_Y, z);
  };

  /** Khi đang kéo thẻ lại gần rìa khung nhìn, mặt bàn tự trượt nhẹ để thả sang cột xa dễ dàng. */
  const handleViewportDragOver = (e: React.DragEvent) => {
    if (!draggedTaskId) return;
    const vp = viewportRef.current;
    if (!vp) return;
    const r = vp.getBoundingClientRect();
    const edge = 56;
    let vx = 0;
    let vy = 0;
    if (e.clientX < r.left + edge) vx = 14;
    else if (e.clientX > r.right - edge) vx = -14;
    if (e.clientY < r.top + edge) vy = 12;
    else if (e.clientY > r.bottom - edge) vy = -12;
    if (vx !== 0 || vy !== 0) {
      const cur = cameraRef.current;
      applyCamera(cur.x + vx, cur.y + vy, cur.zoom);
    }
  };

  // Cột sắp theo thứ hạng kéo thả; cột Xong: xong gần nhất lên đầu
  const rank = (t: AppObject) => (t.boardRank === null || t.boardRank === undefined ? Number.POSITIVE_INFINITY : t.boardRank);
  const doneAt = (t: AppObject) => new Date(t.completedAt ?? t.updatedAt).getTime() || 0;
  const sortedColumn = (col: TaskColumn) => {
    const list = tasks.filter((t) => columnOf(t, columns)?.id === col.id);
    return col.group === 'DONE'
      ? list.sort((a, b) => doneAt(b) - doneAt(a))
      : list.sort((a, b) => (rank(a) === rank(b) ? 0 : rank(a) < rank(b) ? -1 : 1));
  };

  const visible = columns.filter((c) => showCancelled || c.group !== 'CANCELLED');
  const lanes = GROUP_ORDER.map((group) => ({ group, cols: visible.filter((c) => c.group === group) })).filter((g) => g.cols.length > 0);

  const originOf = (task: AppObject): BoardPlace => {
    const col = columnOf(task, columns);
    const list = col ? sortedColumn(col) : [];
    const i = list.findIndex((t) => t.id === task.id);
    return { status: (task.status ?? 'TODO') as TaskStatus, columnId: col?.id, beforeId: list[i - 1]?.id, afterId: list[i + 1]?.id };
  };

  const moveTo = (task: AppObject, target: TaskColumn) => {
    const others = sortedColumn(target).filter((t) => t.id !== task.id);
    const last = target.group === 'DONE' ? undefined : others[others.length - 1]?.id;
    void onMove({ taskId: task.id, column: target, beforeId: last, from: originOf(task) }).catch(() => undefined);
  };

  const resetDrag = () => {
    setDraggedTaskId(null);
    setDragOverCol(null);
    setDropIndex(null);
  };

  const handleDragOver = (e: React.DragEvent, col: TaskColumn) => {
    e.preventDefault();
    if (dragOverCol !== col.id) setDragOverCol(col.id);
    if (col.group === 'DONE') {
      if (dropIndex !== null) setDropIndex(null);
      return;
    }
    const cards = Array.from((e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('[data-card-id]'));
    let idx = 0;
    for (const c of cards) {
      if (c.dataset.cardId === draggedTaskId) continue;
      const r = c.getBoundingClientRect();
      if (e.clientY > r.top + r.height / 2) idx += 1;
    }
    if (dropIndex !== idx) setDropIndex(idx);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if ((e.currentTarget as HTMLElement).contains(e.relatedTarget as Node | null)) return;
    setDragOverCol(null);
    setDropIndex(null);
  };

  const handleDrop = async (e: React.DragEvent, target: TaskColumn) => {
    e.preventDefault();
    const idx = dropIndex;
    const taskId = e.dataTransfer.getData('text/plain') || draggedTaskId;
    resetDrag();
    if (!taskId) return;
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;

    const list = sortedColumn(target);
    const others = list.filter((t) => t.id !== taskId);
    const originCol = columnOf(task, columns);
    if (target.group === 'DONE') {
      if (originCol?.id === target.id) return;
      await onMove({ taskId, column: target, from: originOf(task) }).catch(() => undefined);
      return;
    }
    const at = idx === null ? others.length : Math.min(idx, others.length);
    if (originCol?.id === target.id && list.findIndex((t) => t.id === taskId) === at) return;
    await onMove({ taskId, column: target, beforeId: others[at - 1]?.id, afterId: others[at]?.id, from: originOf(task) }).catch(() => undefined);
  };

  const fail = (e: unknown) => toast.error(e instanceof Error ? e.message : 'Không lưu được');
  const renameColumn = async (c: TaskColumn, name: string) => {
    try {
      await m.rename.mutateAsync({ id: c.id, name });
    } catch (e) {
      fail(e);
    }
  };
  const shiftColumn = async (c: TaskColumn, dir: -1 | 1) => {
    const same = columns.filter((x) => x.group === c.group);
    const i = same.findIndex((x) => x.id === c.id);
    const j = i + dir;
    if (j < 0 || j >= same.length) return;
    const next = [...same];
    [next[i], next[j]] = [next[j], next[i]];
    const ids = GROUP_ORDER.flatMap((g) => (g === c.group ? next : columns.filter((x) => x.group === g)).map((x) => x.id));
    try {
      await m.reorder.mutateAsync(ids);
    } catch (e) {
      fail(e);
    }
  };
  const deleteColumn = async (c: TaskColumn) => {
    const target = columns.find((x) => x.group === c.group && x.id !== c.id);
    try {
      await m.remove.mutateAsync(c.id);
      toast.success(`Đã xoá cột «${c.name}»; việc trong cột chuyển sang «${target?.name ?? GROUP_LABEL[c.group]}»`);
    } catch (e) {
      fail(e);
    }
  };
  const addColumn = async (name: string) => {
    try {
      await m.create.mutateAsync({ name, group: 'IN_PROGRESS' });
      return true;
    } catch (e) {
      fail(e);
      return false;
    }
  };

  const cardMenu = (task: AppObject, current: TaskColumn): PopMenuItem[] => {
    const items: PopMenuItem[] = columns
      .filter((x) => x.id !== current.id && x.group !== 'CANCELLED')
      .map((x) => ({ label: `Sang «${x.name}»`, onSelect: () => moveTo(task, x) }));
    if (onCopyTask) items.push({ label: 'Tạo bản sao', onSelect: () => onCopyTask(task), dividerBefore: true });
    if (onTaskDeleted) items.push({ label: 'Xoá', onSelect: () => onTaskDeleted(task), danger: true, dividerBefore: !onCopyTask });
    return items;
  };

  const hasSearch = !!searchQuery.trim();

  const renderCard = (task: AppObject, col: TaskColumn) => {
    const isDragging = draggedTaskId === task.id;
    const due = dueChip(task);
    const pr = task.priority ? PRIORITY[task.priority] : undefined;
    const stepStat = countSteps(task.steps);
    const hasSteps = stepStat.total > 0;
    const closed = task.status === 'DONE' || task.status === 'CANCELLED';
    const isUrgentCard = !closed && (task.priority === 'URGENT' || due?.cls === styles.chipRed);
    const isHighCard = !closed && !isUrgentCard && task.priority === 'HIGH';
    const isMatch = hasSearch && !!matchedIds?.has(task.id);
    const isDimmed = hasSearch && !isMatch;
    const isFocusedMatch = isMatch && focusedTaskId === task.id;
    const stepSummary = isMatch ? findMatchedStepSummary(task.steps, searchQuery) : null;
    return (
      <div
        data-card-id={task.id}
        data-search-match={isMatch ? 'true' : undefined}
        data-search-focused={isFocusedMatch ? 'true' : undefined}
        draggable={!spaceHeld}
        tabIndex={0}
        onDragStart={(e) => {
          e.dataTransfer.setData('text/plain', task.id);
          e.dataTransfer.effectAllowed = 'move';
          setDraggedTaskId(task.id);
        }}
        onDragEnd={resetDrag}
        onClick={() => {
          if (justTouchPannedRef.current) return;
          onSelectTask?.(task);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && e.target === e.currentTarget) onSelectTask?.(task);
        }}
        className={`${styles.card} ${isDragging ? styles.cardDragging : ''} ${closed ? styles.cardClosed : ''} ${task.status === 'CANCELLED' ? styles.cardCancelled : ''} ${isUrgentCard ? styles.cardUrgent : isHighCard ? styles.cardHigh : ''} ${isDimmed ? styles.cardDimmed : ''} ${isMatch ? styles.cardMatched : ''} ${isFocusedMatch ? styles.cardFocusedMatch : ''}`}
      >
        <div className={styles.cardTop}>
          <span className={styles.cardTitle}>
            {isMatch ? renderHighlightedText(task.title, searchQuery, styles.searchMark) : task.title}
          </span>
          <PopMenu label={`Thao tác với «${task.title}»`} className={styles.cardMenuBtn} items={cardMenu(task, col)} />
        </div>
        {stepSummary && (
          <div className={styles.stepMatchLine} data-step-match="true">
            <span className={styles.stepMatchPrefix}>↳ Bước:</span>
            <span className={styles.stepMatchText}>
              {renderHighlightedText(stepSummary.snippet, searchQuery, styles.searchMark)}
            </span>
            {stepSummary.extraCount > 0 && <span className={styles.stepMatchMore}>+{stepSummary.extraCount}</span>}
          </div>
        )}
        {hasSteps && (
          <div className={styles.stepProgress} aria-hidden="true">
            <div
              className={`${styles.stepProgressFill} ${stepStat.done === stepStat.total ? styles.stepProgressDone : ''}`}
              style={{ width: `${Math.round((stepStat.done / stepStat.total) * 100)}%` }}
            />
          </div>
        )}
        {(due || pr || hasSteps || task.recurrence) && (
          <div className={styles.meta}>
            {due && (
              <span className={`${styles.chip} ${due.cls}`} title={`Hạn ${formatDue(task.dueDate)}`}>
                {due.text}
              </span>
            )}
            {pr && !closed && (
              <span className={`${styles.chip} ${pr.cls}`}>
                <Flag size={11} aria-hidden="true" />
                {pr.label}
              </span>
            )}
            <StepsChip steps={task.steps} />
            {task.recurrence && (
              <span className={styles.chip} title={recurrenceText(task.recurrence)} aria-label={`Lặp lại: ${recurrenceText(task.recurrence)}`}>
                <Repeat size={11} aria-hidden="true" />
              </span>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderColumn = (c: TaskColumn, o: { sub: boolean; manage: boolean; index: number; total: number }) => {
    const colTasks = sortedColumn(c);
    const isDone = c.group === 'DONE';
    const hasHiddenDoneMatch = isDone && !showAllDone && hasSearch && colTasks.slice(DONE_PREVIEW).some((t) => matchedIds?.has(t.id));
    const shown = isDone && !showAllDone && !hasHiddenDoneMatch ? colTasks.slice(0, DONE_PREVIEW) : colTasks;
    const isTarget = dragOverCol === c.id;
    const canAddHere = !!spaceId && (c.group === 'TODO' || c.group === 'IN_PROGRESS');
    const bar = <div className={styles.dropBar} aria-hidden="true" />;
    let visibleIndex = 0;
    return (
      <div
        key={c.id}
        data-column-status={c.group}
        data-column-id={c.id}
        className={`${styles.col} ${o.sub ? styles.colSub : ''} ${isTarget ? (isDone ? styles.colTargetDone : styles.colTarget) : ''}`}
        onDragOver={(e) => handleDragOver(e, c)}
        onDragLeave={handleDragLeave}
        onDrop={(e) => void handleDrop(e, c)}
      >
        <ColumnHead
          col={c}
          count={colTasks.length}
          sub={o.sub}
          manage={o.manage}
          index={o.index}
          total={o.total}
          onRename={(name) => void renameColumn(c, name)}
          onShift={(dir) => void shiftColumn(c, dir)}
          onDelete={() => void deleteColumn(c)}
        />
        <div className={styles.cards}>
          {shown.map((task) => {
            const isDragging = draggedTaskId === task.id;
            const before = isTarget && !isDone && !isDragging && dropIndex === visibleIndex;
            if (!isDragging) visibleIndex += 1;
            return (
              <React.Fragment key={task.id}>
                {before && bar}
                {renderCard(task, c)}
              </React.Fragment>
            );
          })}
          {isTarget && !isDone && dropIndex !== null && dropIndex >= visibleIndex && colTasks.length > 0 && bar}
          {colTasks.length === 0 && <div className={styles.empty}>{isTarget ? 'Thả vào đây' : 'Chưa có việc'}</div>}
        </div>
        {isDone && colTasks.length > DONE_PREVIEW && (
          <button type="button" className={styles.more} onClick={() => setShowAllDone((v) => !v)}>
            {showAllDone ? 'Thu gọn' : `Hiện thêm ${colTasks.length - DONE_PREVIEW} việc`}
          </button>
        )}
        {canAddHere &&
          (adding === c.id ? (
            <div className={styles.addTaskForm} data-no-pan>
              <TaskAdd variant="column" spaceId={spaceId!} status={c.group} columnId={c.id} autoFocus onCancel={() => setAdding(null)} />
            </div>
          ) : (
            <button type="button" className={styles.addTask} aria-label={`Thêm việc vào cột ${c.name}`} onClick={() => setAdding(c.id)}>
              <Plus size={15} aria-hidden="true" />
              Thêm việc
            </button>
          ))}
      </div>
    );
  };

  const gridSize = Math.max(12, Math.round(22 * zoom));

  return (
    <div
      ref={viewportRef}
      className={`${styles.viewport} ${isPanning ? styles.viewportGrabbing : ''} ${spaceHeld ? styles.viewportSpace : ''}`}
      style={{
        backgroundSize: `${gridSize}px ${gridSize}px`,
        backgroundPosition: `${pan.x}px ${pan.y}px`,
      }}
      onMouseDown={handleMouseDown}
      onDragOver={handleViewportDragOver}
      aria-label="Mặt bàn Bảng công việc"
    >
      <div
        ref={worldRef}
        className={`${styles.world} ${smoothGlide && !isPanning ? styles.worldSmooth : ''}`}
        style={{
          transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
        }}
      >
        <div className={styles.board}>
          {lanes.map(({ group, cols }) => {
            const grouped = cols.length > 1;
            const manage = !!spaceId && ADDABLE_GROUPS.includes(group);
            const progress = group === 'IN_PROGRESS';
            const total = progress ? cols.reduce((n, c) => n + sortedColumn(c).length, 0) : 0;
            const n = cols.length;
            return (
              <section
                key={group}
                aria-label={`Nhóm ${GROUP_LABEL[group]}`}
                data-group={group}
                className={`${styles.lane} ${styles[`lane${group}`] ?? ''}`}
              >
                {grouped && (
                  <div className={styles.groupHead}>
                    <span className={`${styles.dot} ${styles[`dot${group}`]}`} aria-hidden="true" />
                    <span className={styles.groupTitle}>{GROUP_LABEL[group]}</span>
                    <span className={`${styles.count} ${styles[`count${group}`] ?? ''}`}>{total}</span>
                  </div>
                )}
                <div className={styles.laneCols}>
                  {cols.map((c, index) => renderColumn(c, { sub: grouped, manage, index, total: n }))}
                  {manage && progress && (
                    <div className={styles.addColSlot}>
                      <AddColumn full={n >= MAX_PROGRESS_COLUMNS} onAdd={addColumn} />
                    </div>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </div>

      {/* Cụm điều khiển nổi góc dưới phải giống Sơ đồ / Bản đồ */}
      <div className={styles.hud} role="toolbar" aria-label="Điều khiển mặt bàn Bảng" data-no-pan>
        <button
          type="button"
          className={styles.hudBtn}
          aria-label="Thu nhỏ bảng"
          title="Thu nhỏ (Ctrl + lăn xuống)"
          disabled={zoom <= MIN_ZOOM}
          onClick={() => stepZoom(-ZOOM_STEP)}
        >
          <Minus size={14} />
        </button>
        <button
          type="button"
          className={styles.hudZoomLabel}
          aria-label="Đặt lại thu phóng 100%"
          title="Về kích thước chuẩn 100%"
          onClick={resetZoom100}
        >
          {Math.round(zoom * 100)}%
        </button>
        <button
          type="button"
          className={styles.hudBtn}
          aria-label="Phóng to bảng"
          title="Phóng to (Ctrl + lăn lên)"
          disabled={zoom >= MAX_ZOOM}
          onClick={() => stepZoom(ZOOM_STEP)}
        >
          <Plus size={14} />
        </button>
        <span className={styles.hudSep} aria-hidden="true" />
        <button
          type="button"
          className={styles.hudFitBtn}
          aria-label="Vừa khung"
          title="Căn vừa khít từ đầu Cần làm tới đầu Xong"
          onClick={fitBoard}
        >
          <Maximize2 size={13} aria-hidden="true" />
          <span>Vừa khung</span>
        </button>
      </div>
    </div>
  );
}
