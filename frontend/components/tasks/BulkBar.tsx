'use client';

import React, { useEffect, useState } from 'react';
import { Check, Trash2, X } from 'lucide-react';
import { useBulkTasks } from '@/hooks/useBulkTasks';
import { useObjects } from '@/hooks/useObjects';
import { useSpaces } from '@/hooks/useSpaces';
import { featureOn } from '@/lib/features';
import DateTimeInput from '@/components/ui/DateTimeInput';
import type { AppObject, Priority } from '@/lib/objects-api';
import styles from './BulkBar.module.css';
import { NEW_MILESTONE, useNewMilestone } from '@/components/capture/useNewMilestone';

const PRIO: { value: Priority; label: string }[] = [
  { value: 'URGENT', label: 'Khẩn cấp' },
  { value: 'HIGH', label: 'Cao' },
  { value: 'MEDIUM', label: 'Trung bình' },
  { value: 'LOW', label: 'Thấp' },
];

/**
 * Thanh thao tác khi chọn nhiều việc (Danh sách, Bảng tính; 24/11): Xong, Dời hạn, Ưu tiên, Mốc, Chuyển Không gian, Xoá.
 * Mỗi thao tác làm cho cả nhóm một lượt và chỉ một lần Hoàn tác. Dùng ô chọn có sẵn của trình duyệt cho gọn và dễ dùng
 * bằng bàn phím. Esc để bỏ chọn.
 */
export default function BulkBar({ tasks, spaceId, onClear }: { tasks: AppObject[]; spaceId?: string; onClear: () => void }) {
  const bulk = useBulkTasks();
  const { data: spaces = [] } = useSpaces();
  const here = spaces.find((s) => s.id === spaceId);
  const msOn = !!spaceId && featureOn(here?.settings, 'enableMilestones');
  const { data: milestones = [] } = useObjects({ type: 'TASK', kind: 'MILESTONE', spaceId }, { enabled: msOn });
  const newMilestone = useNewMilestone(msOn ? spaceId : null);
  const [busy, setBusy] = useState(false);
  const [picking, setPicking] = useState(false);
  const open = tasks.filter((t) => t.status !== 'DONE' && t.status !== 'CANCELLED');
  // Chuyển: sang Không gian khác với Không gian đang xem (đang ở «Tất cả việc» thì mọi Không gian)
  const targets = spaces.filter((s) => !s.archivedAt && s.id !== spaceId);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (e.key === 'Escape' && !el?.closest('input, select, textarea, [role="dialog"]')) onClear();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClear]);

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

  return (
    <div className={styles.bar} role="toolbar" aria-label="Thao tác với việc đã chọn">
      <span className={styles.count} aria-live="polite">
        Đã chọn {tasks.length} việc
      </span>
      <button type="button" className={styles.btn} disabled={busy || open.length === 0} onClick={() => void run(() => bulk.done(open), true)}>
        <Check size={14} aria-hidden="true" /> Xong
      </button>
      <select
        className={styles.sel}
        aria-label="Dời hạn các việc đã chọn"
        value=""
        disabled={busy}
        onChange={(e) => {
          const v = e.target.value;
          if (v === 'pick') setPicking(true);
          else if (v === 'today' || v === 'tomorrow') void run(() => bulk.reschedule(tasks, v));
        }}
      >
        <option value="">Dời hạn…</option>
        <option value="today">Sang hôm nay</option>
        <option value="tomorrow">Sang mai</option>
        <option value="pick">Chọn ngày…</option>
      </select>
      {picking && (
        <span className={styles.date}>
          <DateTimeInput dateOnly aria-label="Dời sang ngày" value="" onChange={pickDay} />
        </span>
      )}
      <select
        className={styles.sel}
        aria-label="Đặt ưu tiên cho việc đã chọn"
        value=""
        disabled={busy}
        onChange={(e) => {
          const v = e.target.value;
          if (v) void run(() => bulk.priority(tasks, v as Priority));
        }}
      >
        <option value="">Ưu tiên…</option>
        {PRIO.map((p) => (
          <option key={p.value} value={p.value}>
            {p.label}
          </option>
        ))}
      </select>
      {msOn && (milestones.length > 0 || newMilestone) && (
        <select
          className={styles.sel}
          aria-label="Gắn việc đã chọn vào mốc"
          value=""
          disabled={busy}
          onChange={(e) => {
            const v = e.target.value;
            // «＋ Thêm mốc…» (QD-82): thêm mốc mới rồi gắn cả nhóm vào đó
            if (v === NEW_MILESTONE) newMilestone?.((m) => void run(() => bulk.milestone(tasks, m.id)));
            else if (v) void run(() => bulk.milestone(tasks, v === 'none' ? null : v));
          }}
        >
          <option value="">Mốc…</option>
          {milestones
            .filter((m) => m.status !== 'DONE' && m.status !== 'CANCELLED')
            .map((m) => (
              <option key={m.id} value={m.id}>
                {m.title}
              </option>
            ))}
          {newMilestone && <option value={NEW_MILESTONE}>＋ Thêm mốc…</option>}
          <option value="none">Bỏ khỏi mốc</option>
        </select>
      )}
      {targets.length > 0 && (
        <select
          className={styles.sel}
          aria-label="Chuyển việc đã chọn sang Không gian khác"
          value=""
          disabled={busy}
          onChange={(e) => {
            const v = e.target.value;
            const to = targets.find((s) => s.id === v);
            if (to) void run(() => bulk.move(tasks, { id: to.id, name: to.name }), true);
          }}
        >
          <option value="">Chuyển sang…</option>
          {targets.map((s) => (
            <option key={s.id} value={s.id}>
              {s.icon} {s.name}
            </option>
          ))}
        </select>
      )}
      <button type="button" className={`${styles.btn} ${styles.danger}`} disabled={busy} onClick={() => void run(() => bulk.trash(tasks), true)}>
        <Trash2 size={14} aria-hidden="true" /> Xoá
      </button>
      <button type="button" className={styles.clear} onClick={onClear} aria-label="Bỏ chọn" title="Bỏ chọn (Esc)">
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );
}
