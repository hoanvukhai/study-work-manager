'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarClock,
  CalendarOff,
  CalendarPlus,
  Check,
  CheckCheck,
  ChevronUp,
  Flag,
  FolderInput,
  RotateCcw,
  Sun,
  Sunrise,
  Trash2,
  X,
} from 'lucide-react';
import { useBulkTasks } from '@/hooks/useBulkTasks';
import { useSpaces } from '@/hooks/useSpaces';
import DateTimeInput from '@/components/ui/DateTimeInput';
import { localDateKey } from '@/lib/datetime';
import type { AppObject, Priority } from '@/lib/objects-api';
import styles from './BulkBar.module.css';

type MenuKind = 'due' | 'priority' | 'move' | null;

const PRIO: { value: Priority; label: string; dotCls: string }[] = [
  { value: 'URGENT', label: 'Khẩn cấp', dotCls: styles.dotUrgent },
  { value: 'HIGH', label: 'Cao', dotCls: styles.dotHigh },
  { value: 'MEDIUM', label: 'Trung bình', dotCls: styles.dotMedium },
  { value: 'LOW', label: 'Thấp', dotCls: styles.dotLow },
];

const shortWeekdayDate = (d: Date) => {
  const wd = d.getDay() === 0 ? 'CN' : `T${d.getDay() + 1}`;
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${wd}, ${dd}/${mm}`;
};

interface Props {
  tasks: AppObject[];
  totalVisible: number;
  allSelected: boolean;
  onToggleAll: () => void;
  spaceId?: string;
  onClear: () => void;
  onExit?: () => void;
}

/**
 * Floating Action Dock dưới đáy khi bật «Chọn nhiều»:
 * - Toàn bộ các menu (Dời hạn, Ưu tiên, Chuyển sang) bung ngược lên trên dạng Popover hiện đại, có màu sắc & icon trực quan.
 * - Khi chọn các việc đã hoàn thành thì nút «✓ Xong» tự động chuyển thành «↺ Mở lại».
 */
export default function BulkBar({ tasks, totalVisible, allSelected, onToggleAll, spaceId, onClear, onExit }: Props) {
  const bulk = useBulkTasks();
  const { data: spaces = [] } = useSpaces();
  const [busy, setBusy] = useState(false);
  const [openMenu, setOpenMenu] = useState<MenuKind>(null);
  const barRef = useRef<HTMLDivElement>(null);

  const openTasks = tasks.filter((t) => t.status !== 'DONE' && t.status !== 'CANCELLED');
  const doneTasks = tasks.filter((t) => t.status === 'DONE');
  const clearableDueTasks = tasks.filter((t) => !!t.dueDate && !t.recurrence);
  const movableDueTasks = tasks.filter((t) => !t.recurrence);
  const targets = spaces.filter((s) => !s.archivedAt && s.id !== spaceId);
  const hasSelection = tasks.length > 0;

  // Ngày gợi ý nhanh trong menu Dời hạn
  const datePresets = useMemo(() => {
    const now = new Date();
    const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const daysToMonday = (8 - now.getDay()) % 7 || 7;
    const nextMonday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysToMonday);
    return {
      todayHint: shortWeekdayDate(now),
      tomorrowHint: shortWeekdayDate(tomorrow),
      mondayHint: shortWeekdayDate(nextMonday),
      mondayKey: localDateKey(nextMonday),
    };
  }, []);

  // Nếu mọi việc đang chọn có chung 1 mức ưu tiên thì đánh dấu ✓ trong menu
  const sharedPriority = useMemo<Priority | null>(() => {
    if (tasks.length === 0) return null;
    const first = (tasks[0].priority ?? 'MEDIUM') as Priority;
    return tasks.every((t) => (t.priority ?? 'MEDIUM') === first) ? first : null;
  }, [tasks]);

  useEffect(() => {
    if (!hasSelection) setOpenMenu(null);
  }, [hasSelection]);

  // Bấm ra ngoài thanh dock thì đóng menu đang mở
  useEffect(() => {
    if (!openMenu) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node | null;
      if (t && barRef.current?.contains(t)) return;
      setOpenMenu(null);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [openMenu]);

  // Esc theo nấc tự nhiên: Đóng menu đang mở → Bỏ chọn → Thoát chế độ Chọn nhiều
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (e.key !== 'Escape' || el?.closest('[role="dialog"]')) return;
      if (openMenu) {
        e.stopPropagation();
        setOpenMenu(null);
      } else if (el?.closest('input, select, textarea')) {
        return;
      } else if (hasSelection) {
        onClear();
      } else {
        onExit?.();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [openMenu, hasSelection, onClear, onExit]);

  const run = async (fn: () => Promise<unknown>, clear = false) => {
    if (busy) return;
    setOpenMenu(null);
    setBusy(true);
    try {
      await fn();
      if (clear) onClear();
    } finally {
      setBusy(false);
    }
  };

  const toggleMenu = (kind: Exclude<MenuKind, null>) => {
    if (busy) return;
    setOpenMenu((cur) => (cur === kind ? null : kind));
  };

  if (!hasSelection) {
    return (
      <div className={styles.dockWrap}>
        <div className={`${styles.bar} ${styles.barIdle}`} role="region" aria-label="Chế độ chọn nhiều">
          {totalVisible > 0 && (
            <button type="button" className={styles.selectAllBtn} onClick={onToggleAll}>
              <CheckCheck size={14} aria-hidden="true" />
              <span>Chọn tất cả ({totalVisible})</span>
            </button>
          )}
          <span className={styles.idleHint}>Bấm vào dòng để chọn · giữ Shift để chọn liền một đoạn</span>
          {onExit && (
            <button type="button" className={styles.exitBtn} onClick={onExit} title="Thoát chế độ Chọn nhiều (Esc)">
              <X size={14} aria-hidden="true" />
              <span>Thoát</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={styles.dockWrap}>
      <div ref={barRef} className={styles.bar} role="toolbar" aria-label="Thao tác với việc đã chọn">
        <span className={styles.countBadge} aria-live="polite">
          Đã chọn {tasks.length} việc
        </span>

        {totalVisible > 1 && (
          <button type="button" className={styles.ghostLink} onClick={onToggleAll} disabled={busy}>
            {allSelected ? 'Bỏ hết' : `Tất cả (${totalVisible})`}
          </button>
        )}

        <span className={styles.sep} aria-hidden="true" />

        {/* Có việc chưa xong → Xong; toàn việc đã xong → Mở lại */}
        {openTasks.length > 0 ? (
          <button
            type="button"
            className={`${styles.btn} ${styles.btnSuccess}`}
            disabled={busy}
            onClick={() => void run(() => bulk.done(openTasks), true)}
          >
            <Check size={14} strokeWidth={2.5} aria-hidden="true" />
            <span>Xong</span>
          </button>
        ) : (
          <button
            type="button"
            className={styles.btn}
            disabled={busy || doneTasks.length === 0}
            onClick={() => void run(() => bulk.reopen(doneTasks), true)}
          >
            <RotateCcw size={14} aria-hidden="true" />
            <span>Mở lại</span>
          </button>
        )}

        {/* Menu 1: Dời hạn (bung ngược lên trên) */}
        <div className={styles.popAnchor}>
          <button
            type="button"
            className={`${styles.btn} ${openMenu === 'due' ? styles.btnActive : ''}`}
            aria-label="Dời hạn các việc đã chọn"
            aria-haspopup="menu"
            aria-expanded={openMenu === 'due'}
            disabled={busy || movableDueTasks.length === 0}
            title={movableDueTasks.length === 0 ? 'Việc lặp lại không dời hạn tay để giữ chu kỳ' : 'Dời hạn cho các việc đã chọn'}
            onClick={() => toggleMenu('due')}
          >
            <CalendarClock size={14} className={styles.btnIcon} aria-hidden="true" />
            <span>Dời hạn</span>
            <ChevronUp size={13} className={`${styles.caret} ${openMenu === 'due' ? styles.caretOpen : ''}`} aria-hidden="true" />
          </button>

          {openMenu === 'due' && (
            <div className={`${styles.popover} ${styles.popoverDue}`} role="menu" aria-label="Dời hạn các việc đã chọn">
              <div className={styles.popHeading}>Dời hạn chót</div>
              <button type="button" role="menuitem" className={styles.popItem} onClick={() => void run(() => bulk.reschedule(tasks, 'today'))}>
                <Sun size={14} className={styles.iconAmber} aria-hidden="true" />
                <span className={styles.popLabel}>Sang hôm nay</span>
                <span className={styles.popHint}>{datePresets.todayHint}</span>
              </button>
              <button type="button" role="menuitem" className={styles.popItem} onClick={() => void run(() => bulk.reschedule(tasks, 'tomorrow'))}>
                <Sunrise size={14} className={styles.iconBlue} aria-hidden="true" />
                <span className={styles.popLabel}>Sang ngày mai</span>
                <span className={styles.popHint}>{datePresets.tomorrowHint}</span>
              </button>
              <button
                type="button"
                role="menuitem"
                className={styles.popItem}
                onClick={() => void run(() => bulk.reschedule(tasks, { day: datePresets.mondayKey }))}
              >
                <CalendarPlus size={14} className={styles.iconPurple} aria-hidden="true" />
                <span className={styles.popLabel}>Đầu tuần sau</span>
                <span className={styles.popHint}>{datePresets.mondayHint}</span>
              </button>

              {clearableDueTasks.length > 0 && (
                <button type="button" role="menuitem" className={styles.popItem} onClick={() => void run(() => bulk.clearDue(tasks))}>
                  <CalendarOff size={14} className={styles.iconMuted} aria-hidden="true" />
                  <span className={styles.popLabel}>Bỏ hạn chót</span>
                </button>
              )}

              <div className={styles.popDivider} role="separator" />
              <div className={styles.popDateBlock}>
                <span className={styles.popDateLabel}>Chọn ngày khác</span>
                <DateTimeInput
                  dateOnly
                  aria-label="Dời sang ngày"
                  value=""
                  onChange={(v) => {
                    if (v) void run(() => bulk.reschedule(tasks, { day: v }));
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Menu 2: Ưu tiên (bung ngược lên trên, có chấm màu trực quan) */}
        <div className={styles.popAnchor}>
          <button
            type="button"
            className={`${styles.btn} ${openMenu === 'priority' ? styles.btnActive : ''}`}
            aria-label="Đặt ưu tiên cho việc đã chọn"
            aria-haspopup="menu"
            aria-expanded={openMenu === 'priority'}
            disabled={busy}
            onClick={() => toggleMenu('priority')}
          >
            <Flag size={13} className={styles.btnIcon} aria-hidden="true" />
            <span>Ưu tiên</span>
            <ChevronUp size={13} className={`${styles.caret} ${openMenu === 'priority' ? styles.caretOpen : ''}`} aria-hidden="true" />
          </button>

          {openMenu === 'priority' && (
            <div className={`${styles.popover} ${styles.popoverPriority}`} role="menu" aria-label="Đặt ưu tiên cho việc đã chọn">
              <div className={styles.popHeading}>Mức ưu tiên</div>
              {PRIO.map((p) => {
                const isCurrent = sharedPriority === p.value;
                return (
                  <button
                    key={p.value}
                    type="button"
                    role="menuitem"
                    className={`${styles.popItem} ${isCurrent ? styles.popItemCurrent : ''}`}
                    onClick={() => void run(() => bulk.priority(tasks, p.value))}
                  >
                    <span className={`${styles.prioDot} ${p.dotCls}`} aria-hidden="true" />
                    <span className={styles.popLabel}>{p.label}</span>
                    {isCurrent && <Check size={14} className={styles.checkMark} aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Menu 3: Chuyển sang Không gian khác (bung ngược lên trên) */}
        {targets.length > 0 && (
          <div className={styles.popAnchor}>
            <button
              type="button"
              className={`${styles.btn} ${openMenu === 'move' ? styles.btnActive : ''}`}
              aria-label="Chuyển việc đã chọn sang Không gian khác"
              aria-haspopup="menu"
              aria-expanded={openMenu === 'move'}
              disabled={busy}
              onClick={() => toggleMenu('move')}
            >
              <FolderInput size={14} className={styles.btnIcon} aria-hidden="true" />
              <span>Chuyển sang</span>
              <ChevronUp size={13} className={`${styles.caret} ${openMenu === 'move' ? styles.caretOpen : ''}`} aria-hidden="true" />
            </button>

            {openMenu === 'move' && (
              <div className={`${styles.popover} ${styles.popoverMove}`} role="menu" aria-label="Chuyển việc đã chọn sang Không gian khác">
                <div className={styles.popHeading}>Chuyển tới Không gian</div>
                <div className={styles.popScroll}>
                  {targets.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      role="menuitem"
                      className={styles.popItem}
                      onClick={() => void run(() => bulk.move(tasks, { id: s.id, name: s.name }), true)}
                    >
                      <span className={styles.spaceEmoji} aria-hidden="true">
                        {s.icon || '📁'}
                      </span>
                      <span className={styles.popLabel}>{s.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <span className={styles.sep} aria-hidden="true" />

        <button
          type="button"
          className={`${styles.btn} ${styles.danger}`}
          disabled={busy}
          onClick={() => void run(() => bulk.trash(tasks), true)}
        >
          <Trash2 size={14} aria-hidden="true" />
          <span>Xoá</span>
        </button>

        <button type="button" className={styles.clear} onClick={onClear} aria-label="Bỏ chọn" title="Bỏ chọn (Esc)">
          <X size={15} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
