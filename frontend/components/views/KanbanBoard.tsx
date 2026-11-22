'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Flag, MoreHorizontal, Plus, Repeat } from 'lucide-react';
import type { AppObject, TaskStatus } from '@/lib/objects-api';
import TaskAdd from '@/components/capture/TaskAdd';
import StepsChip from '@/components/tasks/StepsChip';
import { useToast } from '@/components/ui/Toast';
import { useColumnMutations } from '@/hooks/useColumns';
import { countSteps } from '@/lib/steps';
import { daysFromToday, formatDue } from '@/lib/datetime';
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
}

/** Cột Xong chỉ hiện chừng này việc xong gần nhất, còn lại bấm «Hiện thêm». */
const DONE_PREVIEW = 10;

const PRIORITY: Partial<Record<string, { label: string; cls: string }>> = {
  URGENT: { label: 'Khẩn cấp', cls: styles.chipRed },
  HIGH: { label: 'Cao', cls: styles.chipWarn },
};

const clean = (v: string) => v.replace(/\s+/g, ' ').trim();

/** Hạn trên thẻ: «Hôm nay», «Mai», «Quá hạn 2 ngày» (đỏ), còn lại «T6 27/11». Việc đã xong / huỷ thì chỉ ghi ngày. */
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

interface MenuItem {
  label: string;
  onSelect: () => void;
  danger?: boolean;
  disabled?: boolean;
  dividerBefore?: boolean;
}

/**
 * Nút ⋯ và menu của nó. Menu nằm ngoài Bảng (portal, vị trí cố định) nên không bị khung cuộn của Bảng cắt;
 * bấm ra ngoài, Esc, cuộn trang thì đóng. Bấm trong menu không lan ra thẻ (không mở khung chi tiết).
 */
function PopMenu({ label, items, className }: { label: string; items: MenuItem[]; className: string }) {
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!pos) return;
    const outside = (e: Event) => {
      const t = e.target as Node;
      if (menuRef.current?.contains(t) || btnRef.current?.contains(t)) return;
      setPos(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      setPos(null);
      btnRef.current?.focus();
    };
    const close = () => setPos(null);
    document.addEventListener('mousedown', outside);
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('mousedown', outside);
      document.removeEventListener('keydown', onKey, true);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [pos]);

  const open = () => {
    const r = btnRef.current?.getBoundingClientRect();
    if (!r) return;
    const width = 220;
    const height = items.length * 34 + items.filter((i) => i.dividerBefore).length * 9 + 12;
    const left = Math.max(8, Math.min(r.right - width, window.innerWidth - width - 8));
    const top = window.innerHeight - r.bottom > height + 8 ? r.bottom + 4 : Math.max(8, r.top - height - 4);
    setPos({ top, left });
  };

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        className={`${className} ${pos ? styles.menuBtnOpen : ''}`}
        aria-label={label}
        title={label}
        aria-haspopup="menu"
        aria-expanded={!!pos}
        draggable={false}
        onClick={(e) => {
          e.stopPropagation();
          if (pos) setPos(null);
          else open();
        }}
      >
        <MoreHorizontal size={16} />
      </button>
      {pos &&
        createPortal(
          <div ref={menuRef} role="menu" aria-label={label} className={styles.menu} style={{ top: pos.top, left: pos.left }} onClick={(e) => e.stopPropagation()}>
            {items.map((it, i) => (
              <React.Fragment key={i}>
                {it.dividerBefore && <div className={styles.menuDivider} role="separator" />}
                <button
                  type="button"
                  role="menuitem"
                  className={`${styles.menuItem} ${it.danger ? styles.menuDanger : ''}`}
                  disabled={it.disabled}
                  onClick={(e) => {
                    e.currentTarget.blur(); // bỏ chọn trước khi menu được gỡ
                    setPos(null);
                    it.onSelect();
                  }}
                >
                  {it.label}
                </button>
              </React.Fragment>
            ))}
          </div>,
          document.body,
        )}
    </>
  );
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
              e.currentTarget.blur(); // bỏ chọn trước, ô được gỡ sau
            }
          }}
        />
      ) : (
        <h3 className={styles.colTitle} title={col.name} onDoubleClick={manage ? start : undefined}>
          {col.name}
        </h3>
      )}
      <span className={styles.count}>{count}</span>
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

/** Ô «＋» cuối nhóm Đang làm: bấm thì thành ô gõ tên cột mới; Enter hoặc bấm ra ngoài là thêm, Esc là thôi. */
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
        title={full ? `Nhóm Đang làm đã đủ ${MAX_PROGRESS_COLUMNS} cột` : 'Thêm cột vào nhóm Đang làm'}
        disabled={full}
        onClick={() => setOpen(true)}
      >
        <Plus size={16} />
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
            e.currentTarget.blur(); // bỏ chọn rồi mới thêm (ô được gỡ sau khi thêm xong)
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
 * Bảng (Kanban) theo cột của Không gian (QD-49, QD-51, QD-52). Cần làm | Đang làm (một dải, có thể chia nhiều cột,
 * sửa ngay trên Bảng) | Xong (10 việc gần nhất) | Đã huỷ (khi bật). Kéo thẻ để đổi cột / thứ tự; ⋯ trên thẻ có
 * «Sang «cột»» (dùng được trên điện thoại, nơi không kéo thả được), «Tạo bản sao», «Xoá».
 */
export default function KanbanBoard({ tasks, columns, onMove, onTaskDeleted, onCopyTask, spaceId, onSelectTask, showCancelled = false }: Props) {
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  /** Cột (id) đang rê tới. */
  const [dragOverCol, setDragOverCol] = useState<string | null>(null);
  /** Vị trí chèn trong cột đang rê tới (không tính thẻ đang kéo). */
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  /** Cột (id) đang mở ô thêm việc. */
  const [adding, setAdding] = useState<string | null>(null);
  const [showAllDone, setShowAllDone] = useState(false);
  const m = useColumnMutations(spaceId ?? '');
  const toast = useToast();

  // Cột sắp theo thứ hạng kéo thả (thẻ chưa có thứ hạng giữ thứ tự cũ, nằm sau); cột Xong: xong gần nhất lên đầu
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

  /** Chỗ hiện tại của thẻ (để hoàn tác đặt lại đúng chỗ, đúng cột). */
  const originOf = (task: AppObject): BoardPlace => {
    const col = columnOf(task, columns);
    const list = col ? sortedColumn(col) : [];
    const i = list.findIndex((t) => t.id === task.id);
    return { status: (task.status ?? 'TODO') as TaskStatus, columnId: col?.id, beforeId: list[i - 1]?.id, afterId: list[i + 1]?.id };
  };

  /** ⋯ → «Sang «cột»»: đặt cuối cột đích. */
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
      // Cột Xong xếp theo lúc xong: không chọn vị trí
      if (dropIndex !== null) setDropIndex(null);
      return;
    }
    // Vị trí chèn = số thẻ (trừ thẻ đang kéo) có tâm nằm phía trên con trỏ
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
    // Chỉ coi là rời cột khi con trỏ ra khỏi cột (không phải chui vào thẻ con)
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
    // Thả lại đúng chỗ cũ trong cùng cột thì không làm gì
    if (originCol?.id === target.id && list.findIndex((t) => t.id === taskId) === at) return;
    await onMove({ taskId, column: target, beforeId: others[at - 1]?.id, afterId: others[at]?.id, from: originOf(task) }).catch(() => undefined);
  };

  // Sửa cột Đang làm ngay trên Bảng (QD-52)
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

  const cardMenu = (task: AppObject, current: TaskColumn): MenuItem[] => {
    const items: MenuItem[] = columns.filter((x) => x.id !== current.id).map((x) => ({ label: `Sang «${x.name}»`, onSelect: () => moveTo(task, x) }));
    if (onCopyTask) items.push({ label: 'Tạo bản sao', onSelect: () => onCopyTask(task), dividerBefore: true });
    if (onTaskDeleted) items.push({ label: 'Xoá', onSelect: () => onTaskDeleted(task), danger: true, dividerBefore: !onCopyTask });
    return items;
  };

  const renderCard = (task: AppObject, col: TaskColumn) => {
    const isDragging = draggedTaskId === task.id;
    const due = dueChip(task);
    const pr = task.priority ? PRIORITY[task.priority] : undefined;
    const hasSteps = countSteps(task.description).total > 0;
    const closed = task.status === 'DONE' || task.status === 'CANCELLED';
    return (
      <div
        data-card-id={task.id}
        draggable
        tabIndex={0}
        onDragStart={(e) => {
          e.dataTransfer.setData('text/plain', task.id);
          e.dataTransfer.effectAllowed = 'move';
          setDraggedTaskId(task.id);
        }}
        onDragEnd={resetDrag}
        onClick={() => onSelectTask?.(task)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && e.target === e.currentTarget) onSelectTask?.(task);
        }}
        className={`${styles.card} ${isDragging ? styles.cardDragging : ''} ${closed ? styles.cardClosed : ''} ${task.status === 'CANCELLED' ? styles.cardCancelled : ''}`}
      >
        <div className={styles.cardTop}>
          <span className={styles.cardTitle}>{task.title}</span>
          <PopMenu label={`Thao tác với «${task.title}»`} className={styles.cardMenuBtn} items={cardMenu(task, col)} />
        </div>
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
            <StepsChip description={task.description} />
            {task.recurrence && (
              <span className={styles.chip} title="Việc lặp lại" aria-label="Việc lặp lại">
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
    const shown = isDone && !showAllDone ? colTasks.slice(0, DONE_PREVIEW) : colTasks;
    const isTarget = dragOverCol === c.id;
    const canAddHere = !!spaceId && (c.group === 'TODO' || c.group === 'IN_PROGRESS');
    const bar = <div className={styles.dropBar} aria-hidden="true" />;
    let visibleIndex = 0;
    return (
      <div
        key={c.id}
        data-column-status={c.group}
        data-column-id={c.id}
        className={`${styles.col} ${o.sub ? styles.colSub : ''} ${isTarget ? styles.colTarget : ''}`}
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
        {/* Thêm ngay trong cột: gõ, Enter, gõ tiếp; Esc hoặc bấm ra ngoài khi ô trống thì đóng */}
        {canAddHere &&
          (adding === c.id ? (
            <div className={styles.addTaskForm}>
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

  return (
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
            className={`${styles.lane} ${progress ? styles.laneProgress : ''}`}
            style={progress ? { flex: `${n} 1 ${n * 272 + 48}px`, minWidth: `${n * 252 + 48}px`, maxWidth: `${n * 400 + 48}px` } : undefined}
          >
            {grouped && (
              <div className={styles.groupHead}>
                <span className={`${styles.dot} ${styles[`dot${group}`]}`} aria-hidden="true" />
                <span className={styles.groupTitle}>{GROUP_LABEL[group]}</span>
                <span className={styles.count}>{total}</span>
              </div>
            )}
            <div className={styles.laneCols}>
              {cols.map((c, index) => renderColumn(c, { sub: grouped, manage, index, total: n }))}
              {manage && progress && <AddColumn full={n >= MAX_PROGRESS_COLUMNS} onAdd={addColumn} />}
            </div>
          </section>
        );
      })}
    </div>
  );
}
