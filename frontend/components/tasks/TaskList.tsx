'use client';

import Link from 'next/link';
import React, { useMemo, useState } from 'react';
import { Lock } from 'lucide-react';
import { useObjects, useUpdateObject } from '@/hooks/useObjects';
import { useSpaces } from '@/hooks/useSpaces';
import { useBlockedIds } from '@/hooks/usePlanning';
import { dueGroup, formatDue, formatMinutes, relativeDue, type DueGroup } from '@/lib/datetime';
import type { AppObject } from '@/lib/objects-api';
import TaskAdd from '@/components/capture/TaskAdd';
import { Skeleton } from '@/components/ui/Skeleton';
import styles from './Tasks.module.css';

const GROUPS: { key: DueGroup; label: string }[] = [
  { key: 'late', label: 'Quá hạn' },
  { key: 'today', label: 'Hôm nay và mai' },
  { key: 'week', label: 'Tuần này' },
  { key: 'later', label: 'Sau này' },
  { key: 'none', label: 'Chưa có hạn' },
];
const PRIORITY: Record<string, { label: string; cls: string }> = {
  URGENT: { label: 'Khẩn cấp', cls: styles.chipRed },
  HIGH: { label: 'Cao', cls: styles.chipWarn },
};
const STATUS_TEXT: Record<string, string> = { IN_PROGRESS: 'Đang làm' };

/** Danh sách việc nhóm theo hạn (cách xem mặc định của trang Việc). */
export type TaskScope = 'all' | 'mine';

export default function TaskList({
  spaceId,
  onOpen,
  scope = 'all',
  query = '',
  canAdd = false,
}: {
  spaceId?: string;
  onOpen: (id: string) => void;
  scope?: TaskScope;
  query?: string;
  /** Được thêm việc ở đây: chỉ khi đang ở trong Không gian và không phải người chỉ xem (plan/12 7.3). */
  canAdd?: boolean;
}) {
  const { data: raw = [], isLoading } = useObjects({
    type: 'TASK',
    plain: true, // Mốc có trang riêng
    ...(spaceId && { spaceId }),
    ...(scope === 'mine' && { assignedToMe: true }),
  });
  const q = query.trim().toLowerCase();
  const tasks = q ? raw.filter((t) => t.title.toLowerCase().includes(q)) : raw;
  const { data: spaces = [] } = useSpaces();
  const blocked = useBlockedIds();
  const update = useUpdateObject();
  const [showDone, setShowDone] = useState(false);

  const spaceIcon = useMemo(() => new Map(spaces.map((s) => [s.id, s.icon])), [spaces]);
  // Việc trong Không gian mình chỉ được xem: không tick xong được
  const viewOnly = useMemo(() => new Set(spaces.filter((s) => s.role === 'VIEWER').map((s) => s.id)), [spaces]);

  const { open, done } = useMemo(() => {
    const open: AppObject[] = [];
    const done: AppObject[] = [];
    for (const t of tasks) {
      if (t.status === 'CANCELLED') continue;
      (t.status === 'DONE' ? done : open).push(t);
    }
    const byDue = (a: AppObject, b: AppObject) => (a.dueDate ?? '9').localeCompare(b.dueDate ?? '9');
    open.sort(byDue);
    done.sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''));
    return { open, done };
  }, [tasks]);

  const toggle = (t: AppObject) => update.mutate({ id: t.id, payload: { status: t.status === 'DONE' ? 'TODO' : 'DONE' } });

  // Dòng thêm việc nằm ngay đầu danh sách (plan/12 «Thêm theo khu»): gõ, Enter, gõ tiếp
  const adder = canAdd && spaceId ? <TaskAdd variant="row" spaceId={spaceId} /> : null;

  if (isLoading) return <Skeleton height={260} />;
  if (tasks.length === 0) {
    return (
      <div>
        {adder}
        <div className={styles.empty}>
          <p>
            {q
              ? 'Không có việc nào khớp.'
              : spaceId
                ? canAdd
                  ? 'Không gian này chưa có việc nào. Gõ việc đầu tiên vào ô phía trên.'
                  : 'Không gian này chưa có việc nào.'
                : 'Chưa có việc nào. Việc được thêm bên trong từng Không gian.'}
          </p>
          {!spaceId && (
            <Link href="/spaces" className={styles.primary}>
              Mở trang Không gian →
            </Link>
          )}
        </div>
      </div>
    );
  }

  const row = (t: AppObject) => {
    const rel = relativeDue(t.dueDate);
    const isBlocked = blocked.has(t.id);
    const pr = t.priority ? PRIORITY[t.priority] : null;
    const firstSpace = t.spaceObjects?.[0]?.spaceId;
    return (
      <li key={t.id} className={`${styles.row} ${t.status === 'DONE' ? styles.rowDone : ''} ${isBlocked ? styles.rowBlocked : ''}`}>
        {isBlocked ? (
          <span className={styles.lock} title="Đang chờ việc khác xong"><Lock size={14} /></span>
        ) : firstSpace && viewOnly.has(firstSpace) ? (
          <span className={`${styles.check} ${t.status === 'DONE' ? styles.checked : ''}`} aria-hidden="true" title="Bạn chỉ có quyền xem" />
        ) : (
          <button type="button" className={`${styles.check} ${t.status === 'DONE' ? styles.checked : ''}`} aria-label={t.status === 'DONE' ? 'Mở lại việc' : 'Đánh dấu xong'} onClick={() => toggle(t)} />
        )}
        <button type="button" className={styles.main} onClick={() => onOpen(t.id)}>
          <span className={styles.title}>{t.title}</span>
          <span className={styles.meta}>
            {t.status && STATUS_TEXT[t.status] && <span className={`${styles.chip} ${styles.chipBlue}`}>{STATUS_TEXT[t.status]}</span>}
            {pr && <span className={`${styles.chip} ${pr.cls}`}>{pr.label}</span>}
            {isBlocked && <span className={styles.muted}>đang chờ việc khác</span>}
            {t.estimatedMinutes ? <span className={styles.muted}>{formatMinutes(t.estimatedMinutes)}</span> : null}
          </span>
        </button>
        <span className={styles.side}>
          {t.dueDate && (
            <span className={rel?.tone === 'late' ? styles.late : rel?.tone === 'soon' ? styles.soon : ''} title={rel?.text}>
              {formatDue(t.dueDate)}
            </span>
          )}
          {firstSpace && !spaceId && <span className={styles.space}>{spaceIcon.get(firstSpace) ?? '📁'}</span>}
        </span>
      </li>
    );
  };

  return (
    <div>
      {adder}
      {GROUPS.map((g) => {
        const items = open.filter((t) => dueGroup(t.dueDate) === g.key);
        if (items.length === 0) return null;
        return (
          <section key={g.key} className={styles.group} aria-label={g.label}>
            <h2 className={`${styles.groupTitle} ${g.key === 'late' ? styles.late : ''}`}>
              {g.label} <span className={styles.count}>{items.length}</span>
            </h2>
            <ul className={styles.list}>{items.map(row)}</ul>
          </section>
        );
      })}
      {open.length === 0 && <p className={styles.muted}>Không còn việc nào đang chờ. </p>}
      {done.length > 0 && (
        <section className={styles.group}>
          <button type="button" className={styles.foldBtn} onClick={() => setShowDone((v) => !v)} aria-expanded={showDone}>
            {showDone ? '▾' : '▸'} Xong gần đây <span className={styles.count}>{done.length}</span>
          </button>
          {showDone && <ul className={styles.list}>{done.slice(0, 20).map(row)}</ul>}
        </section>
      )}
    </div>
  );
}
