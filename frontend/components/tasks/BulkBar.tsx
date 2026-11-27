'use client';

import React, { useEffect, useState } from 'react';
import { CalendarClock, Check, CheckCheck, ChevronDown, Flag, FolderInput, Trash2, X } from 'lucide-react';
import { useBulkTasks } from '@/hooks/useBulkTasks';
import { useSpaces } from '@/hooks/useSpaces';
import DateTimeInput from '@/components/ui/DateTimeInput';
import type { AppObject, Priority } from '@/lib/objects-api';
import styles from './BulkBar.module.css';

const PRIO: { value: Priority; label: string }[] = [
  { value: 'URGENT', label: 'Khẩn cấp' },
  { value: 'HIGH', label: 'Cao' },
  { value: 'MEDIUM', label: 'Trung bình' },
  { value: 'LOW', label: 'Thấp' },
];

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
 * Thanh nổi dưới đáy khi bật «Chọn nhiều»:
 * - Lúc chưa chọn việc nào (`tasks.length === 0`): hiện gọn nút «Chọn tất cả», gợi ý Shift-click và nút «Thoát» (không làm giật danh sách).
 * - Khi đã chọn ≥ 1 việc: bung đầy đủ cụm thao tác hàng loạt (Xong, Dời hạn, Ưu tiên, Chuyển Không gian, Xoá) kèm 1 lần Hoàn tác.
 */
export default function BulkBar({ tasks, totalVisible, allSelected, onToggleAll, spaceId, onClear, onExit }: Props) {
  const bulk = useBulkTasks();
  const { data: spaces = [] } = useSpaces();
  const [busy, setBusy] = useState(false);
  const [picking, setPicking] = useState(false);
  const open = tasks.filter((t) => t.status !== 'DONE' && t.status !== 'CANCELLED');
  const targets = spaces.filter((s) => !s.archivedAt && s.id !== spaceId);
  const hasSelection = tasks.length > 0;

  useEffect(() => {
    if (!hasSelection) setPicking(false);
  }, [hasSelection]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (e.key !== 'Escape' || el?.closest('input, select, textarea, [role="dialog"]')) return;
      if (picking) {
        setPicking(false);
      } else if (hasSelection) {
        onClear();
      } else {
        onExit?.();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [picking, hasSelection, onClear, onExit]);

  const run = async (fn: () => Promise<unknown>, clear = false) => {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
      if (clear) onClear();
    } finally {
      setBusy(false);
    }
  };

  const pickDay = (v: string) => {
    if (!v) return;
    setPicking(false);
    void run(() => bulk.reschedule(tasks, { day: v }));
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
      <div className={styles.bar} role="toolbar" aria-label="Thao tác với việc đã chọn">
        <span className={styles.countBadge} aria-live="polite">
          Đã chọn {tasks.length} việc
        </span>

        {totalVisible > 1 && (
          <button type="button" className={styles.ghostLink} onClick={onToggleAll} disabled={busy}>
            {allSelected ? 'Bỏ hết' : `Tất cả (${totalVisible})`}
          </button>
        )}

        <span className={styles.sep} aria-hidden="true" />

        <button
          type="button"
          className={`${styles.btn} ${styles.btnSuccess}`}
          disabled={busy || open.length === 0}
          onClick={() => void run(() => bulk.done(open), true)}
        >
          <Check size={14} strokeWidth={2.5} aria-hidden="true" /> Xong
        </button>

        <label className={styles.selectPill}>
          <CalendarClock size={14} className={styles.pillIcon} aria-hidden="true" />
          <select
            className={styles.nativeSelect}
            aria-label="Dời hạn các việc đã chọn"
            value=""
            disabled={busy}
            onChange={(e) => {
              const v = e.target.value;
              if (v === 'pick') setPicking(true);
              else if (v === 'today' || v === 'tomorrow') void run(() => bulk.reschedule(tasks, v));
            }}
          >
            <option value="">Dời hạn</option>
            <option value="today">Sang hôm nay</option>
            <option value="tomorrow">Sang mai</option>
            <option value="pick">Chọn ngày…</option>
          </select>
          <ChevronDown size={13} className={styles.pillCaret} aria-hidden="true" />
        </label>

        {picking && (
          <span className={styles.datePickerPill}>
            <DateTimeInput dateOnly aria-label="Dời sang ngày" value="" onChange={pickDay} />
            <button
              type="button"
              className={styles.dateClose}
              onClick={() => setPicking(false)}
              aria-label="Đóng chọn ngày"
              title="Huỷ chọn ngày"
            >
              <X size={13} />
            </button>
          </span>
        )}

        <label className={styles.selectPill}>
          <Flag size={13} className={styles.pillIcon} aria-hidden="true" />
          <select
            className={styles.nativeSelect}
            aria-label="Đặt ưu tiên cho việc đã chọn"
            value=""
            disabled={busy}
            onChange={(e) => {
              const v = e.target.value;
              if (v) void run(() => bulk.priority(tasks, v as Priority));
            }}
          >
            <option value="">Ưu tiên</option>
            {PRIO.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
          <ChevronDown size={13} className={styles.pillCaret} aria-hidden="true" />
        </label>

        {targets.length > 0 && (
          <label className={styles.selectPill}>
            <FolderInput size={14} className={styles.pillIcon} aria-hidden="true" />
            <select
              className={styles.nativeSelect}
              aria-label="Chuyển việc đã chọn sang Không gian khác"
              value=""
              disabled={busy}
              onChange={(e) => {
                const v = e.target.value;
                const to = targets.find((s) => s.id === v);
                if (to) void run(() => bulk.move(tasks, { id: to.id, name: to.name }), true);
              }}
            >
              <option value="">Chuyển sang</option>
              {targets.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.icon} {s.name}
                </option>
              ))}
            </select>
            <ChevronDown size={13} className={styles.pillCaret} aria-hidden="true" />
          </label>
        )}

        <span className={styles.sep} aria-hidden="true" />

        <button
          type="button"
          className={`${styles.btn} ${styles.danger}`}
          disabled={busy}
          onClick={() => void run(() => bulk.trash(tasks), true)}
        >
          <Trash2 size={14} aria-hidden="true" /> Xoá
        </button>

        <button type="button" className={styles.clear} onClick={onClear} aria-label="Bỏ chọn" title="Bỏ chọn (Esc)">
          <X size={15} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
