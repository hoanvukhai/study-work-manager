'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useObjects, useSetStatusWithUndo, useUpdateWithUndo, useSetMilestoneWithUndo } from '@/hooks/useObjects';
import { useScope } from '@/lib/scope-context';
import { featureOn } from '@/lib/features';
import type { AppObject, Priority, TaskStatus } from '@/lib/objects-api';
import { dayKey, dayStartIso, withDay } from '@/lib/day';
import { parseMinutes, shortMinutes, formatMinutes } from '@/lib/datetime';
import { fold } from '@/lib/text';
import { useToast } from '@/components/ui/Toast';
import { Skeleton } from '@/components/ui/Skeleton';
import DateTimeInput from '@/components/ui/DateTimeInput';
import BulkBar from '@/components/tasks/BulkBar';
import { stepsText } from '@/lib/steps';
import styles from './TaskSheet.module.css';
import { NEW_MILESTONE, useNewMilestone } from '@/components/capture/useNewMilestone';

const STATUS: { value: TaskStatus; label: string }[] = [
  { value: 'TODO', label: 'Chưa làm' },
  { value: 'IN_PROGRESS', label: 'Đang làm' },
  { value: 'DONE', label: 'Xong' },
  { value: 'CANCELLED', label: 'Đã huỷ' },
];
const PRIO: { value: Priority; label: string }[] = [
  { value: 'URGENT', label: 'Khẩn cấp' },
  { value: 'HIGH', label: 'Cao' },
  { value: 'MEDIUM', label: 'Trung bình' },
  { value: 'LOW', label: 'Thấp' },
];
const PRIO_RANK: Record<string, number> = { URGENT: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
const STATUS_RANK: Record<string, number> = { IN_PROGRESS: 0, TODO: 1, DONE: 2, CANCELLED: 3 };

type SortKey = 'title' | 'status' | 'priority' | 'startAt' | 'dueDate' | 'estimatedMinutes' | 'milestone';
type StatusFilter = 'open' | 'all' | 'DONE' | 'CANCELLED';

/** Giá trị để xếp; null luôn xuống cuối dù xếp xuôi hay ngược. */
function sortValue(t: AppObject, key: SortKey): string | number | null {
  switch (key) {
    case 'title':
      return fold(t.title);
    case 'status':
      return STATUS_RANK[t.status ?? 'TODO'];
    case 'priority':
      return t.priority ? PRIO_RANK[t.priority] : null;
    case 'startAt':
      return t.startAt;
    case 'dueDate':
      return t.dueDate;
    case 'estimatedMinutes':
      return t.estimatedMinutes ?? null;
    case 'milestone':
      return t.milestone ? fold(t.milestone.title) : null;
  }
}

/** Ô ngày kiểu Việt (gõ 06/11/2026 hoặc chọn từ lịch), lưu khi rời ô hoặc Enter như ở khung chi tiết. */
function DateCell({ value, label, onCommit }: { value: string | null; label: string; onCommit: (key: string | null) => void }) {
  return (
    <DateTimeInput dateOnly className={styles.cellDate} aria-label={label} value={value ? dayKey(value) : ''} onChange={(v) => onCommit(v || null)} />
  );
}

/**
 * Tab «Bảng tính» của Công việc (Y-02, 24/11): mỗi việc một dòng, sửa ngay trong ô (tên, trạng thái, ưu tiên, ngày bắt
 * đầu, hạn, ước lượng, mốc), bấm tiêu đề cột để xếp, lọc theo trạng thái, ưu tiên, mốc; chọn nhiều dòng để làm một lượt.
 * Mỗi lần sửa có Hoàn tác (Ctrl+Z hoặc ↶).
 */
export default function TaskSheet({ onOpen }: { onOpen: (id: string) => void }) {
  const { spaceId, space } = useScope();
  const msOn = featureOn(space?.settings, 'enableMilestones');
  const toast = useToast();
  const { data: tasks = [], isLoading } = useObjects({ type: 'TASK', plain: true, spaceId });
  const { data: milestones = [] } = useObjects({ type: 'TASK', kind: 'MILESTONE', spaceId }, { enabled: msOn });
  const newMilestone = useNewMilestone(msOn ? spaceId : null);
  const update = useUpdateWithUndo();
  const setStatus = useSetStatusWithUndo();
  const setMilestone = useSetMilestoneWithUndo();

  const [q, setQ] = useState('');
  const [statusF, setStatusF] = useState<StatusFilter>('open');
  const [prioF, setPrioF] = useState('');
  const [msF, setMsF] = useState('');
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'dueDate', dir: 1 });
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const lastIdx = useRef<number | null>(null);

  const rows = useMemo(() => {
    const term = fold(q.trim());
    const list = tasks.filter((t) => {
      if (statusF === 'open' ? t.status === 'DONE' || t.status === 'CANCELLED' : statusF !== 'all' && t.status !== statusF) return false;
      if (prioF && (t.priority ?? 'MEDIUM') !== prioF) return false;
      if (msOn && msF && (msF === 'none' ? !!t.milestone : t.milestone?.id !== msF)) return false;
      return !term || fold(t.title).includes(term) || fold(stepsText(t.steps)).includes(term);
    });
    return list.sort((a, b) => {
      const va = sortValue(a, sort.key);
      const vb = sortValue(b, sort.key);
      if (va === null || vb === null) return va === vb ? 0 : va === null ? 1 : -1;
      const c = typeof va === 'number' && typeof vb === 'number' ? va - vb : String(va).localeCompare(String(vb));
      return c * sort.dir || (a.createdAt ?? '').localeCompare(b.createdAt ?? '');
    });
  }, [tasks, q, statusF, prioF, msF, msOn, sort]);

  // Bỏ chọn những việc không còn hiện (đã lọc đi, đã xoá)
  const visibleSel = rows.filter((t) => selected.has(t.id));
  const allOn = rows.length > 0 && visibleSel.length === rows.length;
  const totalMin = rows.reduce((s, t) => s + (t.status !== 'DONE' && t.status !== 'CANCELLED' ? (t.estimatedMinutes ?? 0) : 0), 0);

  const sortBy = (key: SortKey) => setSort((s) => (s.key === key ? { key, dir: s.dir === 1 ? -1 : 1 } : { key, dir: 1 }));
  const th = (key: SortKey, label: string, cls = '') => (
    <th className={cls} aria-sort={sort.key === key ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}>
      <button type="button" className={styles.sortBtn} onClick={() => sortBy(key)}>
        {label} <span aria-hidden="true">{sort.key === key ? (sort.dir === 1 ? '▲' : '▼') : ''}</span>
      </button>
    </th>
  );

  const toggleSel = (id: string, idx: number, range: boolean) => {
    // Đọc dòng bấm trước ngay bây giờ: hàm cập nhật của setSelected chạy sau, lúc đó lastIdx đã là dòng này
    const from = range ? lastIdx.current : null;
    setSelected((s) => {
      const n = new Set(s);
      if (from !== null) {
        const [a, b] = from < idx ? [from, idx] : [idx, from];
        const on = !s.has(id);
        for (const r of rows.slice(a, b + 1)) on ? n.add(r.id) : n.delete(r.id);
      } else if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
    lastIdx.current = idx;
  };

  const saveTitle = (t: AppObject, el: HTMLInputElement) => {
    const v = el.value.trim();
    if (v === t.title) return;
    if (!v) {
      el.value = t.title;
      toast.error('Tên việc không được để trống');
      return;
    }
    void update(t, { title: v.slice(0, 255) });
  };
  const saveEstimate = (t: AppObject, el: HTMLInputElement) => {
    const raw = el.value.trim();
    const old = t.estimatedMinutes ?? null;
    if (!raw) {
      if (old !== null) void update(t, { estimatedMinutes: null });
      return;
    }
    const m = parseMinutes(raw);
    if (m === null || m <= 0) {
      el.value = old ? shortMinutes(old) : '';
      toast.error('Chưa hiểu ước lượng. Gõ như 45p, 2h, 1h30');
      return;
    }
    el.value = shortMinutes(m);
    if (m !== old) void update(t, { estimatedMinutes: m });
  };
  const saveStart = (t: AppObject, key: string | null) => {
    const iso = key ? dayStartIso(key) : null;
    if (iso && t.dueDate && dayKey(iso) > dayKey(t.dueDate)) {
      toast.error('Ngày bắt đầu phải trước hoặc cùng ngày với hạn');
      return;
    }
    void update(t, { startAt: iso });
  };
  const saveDue = (t: AppObject, key: string | null) => {
    if (!key && t.recurrence) {
      toast.error('Việc lặp lại cần có hạn. Bỏ lặp lại ở khung chi tiết trước');
      return;
    }
    if (key && t.startAt && key < dayKey(t.startAt)) {
      toast.error('Hạn phải sau hoặc cùng ngày với ngày bắt đầu');
      return;
    }
    void update(t, { dueDate: key ? withDay(t.dueDate, key) : null });
  };

  if (isLoading) return <Skeleton height={300} />;

  return (
    <div>
      <div className="filter-bar" role="search">
        <input className="filter-input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm việc…" aria-label="Tìm việc" />
        <select className="filter-select" value={statusF} onChange={(e) => setStatusF(e.target.value as StatusFilter)} aria-label="Lọc theo trạng thái">
          <option value="open">Đang chờ</option>
          <option value="all">Mọi trạng thái</option>
          <option value="DONE">Đã xong</option>
          <option value="CANCELLED">Đã huỷ</option>
        </select>
        <select className="filter-select" value={prioF} onChange={(e) => setPrioF(e.target.value)} aria-label="Lọc theo ưu tiên">
          <option value="">Mọi ưu tiên</option>
          {PRIO.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>
        {msOn && (
          <select className="filter-select" value={msF} onChange={(e) => setMsF(e.target.value)} aria-label="Lọc theo mốc">
            <option value="">Mọi mốc</option>
            {milestones.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title}
              </option>
            ))}
            <option value="none">Không thuộc mốc</option>
          </select>
        )}
      </div>
      <div className={styles.wrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th className={styles.colSel}>
                <input
                  type="checkbox"
                  aria-label="Chọn mọi việc đang hiện"
                  checked={allOn}
                  ref={(el) => {
                    if (el) el.indeterminate = visibleSel.length > 0 && !allOn;
                  }}
                  onChange={() => setSelected(allOn ? new Set() : new Set(rows.map((t) => t.id)))}
                />
              </th>
              {th('title', 'Tên việc', styles.colTitle)}
              {th('status', 'Trạng thái')}
              {th('priority', 'Ưu tiên')}
              {th('startAt', 'Bắt đầu')}
              {th('dueDate', 'Hạn')}
              {th('estimatedMinutes', 'Ước lượng')}
              {msOn && th('milestone', 'Mốc')}
            </tr>
          </thead>
          <tbody>
            {rows.map((t, i) => (
              <tr key={t.id} className={`${selected.has(t.id) ? styles.rowSel : ''} ${t.status === 'DONE' || t.status === 'CANCELLED' ? styles.rowDone : ''}`}>
                <td className={styles.colSel}>
                  <input
                    type="checkbox"
                    aria-label={`Chọn «${t.title}»`}
                    checked={selected.has(t.id)}
                    onChange={() => undefined}
                    onClick={(e) => toggleSel(t.id, i, e.shiftKey)}
                  />
                </td>
                <td className={styles.colTitle}>
                  <div className={styles.titleCell}>
                    <input
                      key={`${t.id}:${t.title}`}
                      className={`${styles.cellInput} ${styles.titleInput}`}
                      defaultValue={t.title}
                      aria-label={`Tên việc «${t.title}»`}
                      maxLength={255}
                      onBlur={(e) => saveTitle(t, e.currentTarget)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') e.currentTarget.blur();
                        if (e.key === 'Escape') {
                          e.currentTarget.value = t.title;
                          e.currentTarget.blur();
                        }
                      }}
                    />
                    <button type="button" className={styles.open} onClick={() => onOpen(t.id)} aria-label={`Mở «${t.title}»`} title="Mở khung chi tiết">
                      <ArrowUpRight size={14} aria-hidden="true" />
                    </button>
                  </div>
                </td>
                <td>
                  <select className={styles.cellInput} value={t.status ?? 'TODO'} aria-label={`Trạng thái «${t.title}»`} onChange={(e) => void setStatus(t, e.target.value as TaskStatus)}>
                    {STATUS.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </td>
                <td>
                  <select
                    className={`${styles.cellInput} ${t.priority === 'URGENT' ? styles.urgent : t.priority === 'HIGH' ? styles.high : ''}`}
                    value={t.priority ?? 'MEDIUM'}
                    aria-label={`Ưu tiên «${t.title}»`}
                    onChange={(e) => void update(t, { priority: e.target.value as Priority })}
                  >
                    {PRIO.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </td>
                <td>
                  <DateCell value={t.startAt} label={`Ngày bắt đầu «${t.title}»`} onCommit={(k) => saveStart(t, k)} />
                </td>
                <td>
                  <DateCell value={t.dueDate} label={`Hạn «${t.title}»`} onCommit={(k) => saveDue(t, k)} />
                </td>
                <td>
                  <input
                    key={`e:${t.estimatedMinutes ?? ''}`}
                    className={`${styles.cellInput} ${styles.estInput}`}
                    defaultValue={t.estimatedMinutes ? shortMinutes(t.estimatedMinutes) : ''}
                    placeholder="—"
                    aria-label={`Ước lượng «${t.title}»`}
                    onBlur={(e) => saveEstimate(t, e.currentTarget)}
                    onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                  />
                </td>
                {msOn && (
                  <td>
                    <select
                      className={styles.cellInput}
                      value={t.milestone?.id ?? ''}
                      aria-label={`Mốc của «${t.title}»`}
                      onChange={(e) => {
                        const v = e.target.value;
                        // «＋ Thêm mốc…» (QD-82): thêm mốc mới rồi gắn việc này vào đó
                        if (v === NEW_MILESTONE) newMilestone?.((m) => void setMilestone([t], m.id));
                        else void setMilestone([t], v || null);
                      }}
                    >
                      <option value="">—</option>
                      {milestones
                        .filter((m) => m.id === t.milestone?.id || (m.status !== 'DONE' && m.status !== 'CANCELLED'))
                        .map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.title}
                          </option>
                        ))}
                      {newMilestone && <option value={NEW_MILESTONE}>＋ Thêm mốc…</option>}
                    </select>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className={styles.empty}>{tasks.length === 0 ? 'Chưa có việc nào. Thêm việc ở tab Danh sách.' : 'Không có việc nào khớp bộ lọc.'}</p>}
      </div>
      <p className={styles.foot}>
        {rows.length} việc{totalMin > 0 && ` · tổng ước lượng việc chưa xong ${formatMinutes(totalMin)}`}
      </p>
      {visibleSel.length > 0 && <BulkBar tasks={visibleSel} spaceId={spaceId} onClear={() => setSelected(new Set())} />}
    </div>
  );
}
