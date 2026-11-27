'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { CheckSquare, Hand, Kanban, List, Search, X } from 'lucide-react';
import ViewTabs, { useViewParam } from '@/components/layout/ViewTabs';
import TaskList, { type QuickTaskLens } from '@/components/tasks/TaskList';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import { useScope } from '@/lib/scope-context';
import { useObjects } from '@/hooks/useObjects';
import { dueGroup } from '@/lib/datetime';
import type { Priority } from '@/lib/objects-api';
import { Skeleton } from '@/components/ui/Skeleton';
import KanbanScreen from '@/components/screens/KanbanScreen';
import styles from './TasksPage.module.css';

const PRIO_OPTIONS: { value: Priority; label: string }[] = [
  { value: 'URGENT', label: 'Khẩn cấp' },
  { value: 'HIGH', label: 'Cao' },
  { value: 'MEDIUM', label: 'Trung bình' },
  { value: 'LOW', label: 'Thấp' },
];

function TasksInner() {
  const { space, spaceId, spaces, level } = useScope();
  const inside = level === 'inside';
  const views = [
    { value: 'list', label: 'Danh sách', icon: <List size={15} /> },
    { value: 'board', label: 'Bảng', icon: <Kanban size={15} /> },
  ];
  const [viewRaw, setView] = useViewParam(views);
  const view = inside ? viewRaw : 'list';

  const [openId, setOpenId] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [filterSpace, setFilterSpace] = useState('');
  const [prioF, setPrioF] = useState('');
  const [lens, setLens] = useState<QuickTaskLens>('all');
  const [selecting, setSelecting] = useState(false);

  // Chuyển giữa Danh sách ↔ Bảng thì bỏ chế độ chọn nhiều và đóng khung chi tiết đang mở
  useEffect(() => {
    setSelecting(false);
    setOpenId(null);
  }, [view]);

  // Nếu đang lọc "Đã xong" ở Danh sách mà chuyển sang Bảng thì trả về "Đang chờ" để thấy đầy đủ 3 vùng
  useEffect(() => {
    if (view === 'board' && lens === 'done') setLens('all');
  }, [view, lens]);

  const effectiveSpaceId = inside ? spaceId : filterSpace || undefined;
  const canAdd = inside && !!space;

  const { data: rawTasks = [] } = useObjects({
    type: 'TASK',
    ...(effectiveSpaceId ? { spaceId: effectiveSpaceId } : {}),
  });

  const stats = useMemo(() => {
    let open = 0;
    let late = 0;
    let soon = 0;
    let high = 0;
    let done = 0;
    for (const t of rawTasks) {
      if (t.status === 'DONE') {
        done += 1;
        continue;
      }
      if (t.status === 'CANCELLED') continue;
      open += 1;
      const g = dueGroup(t.dueDate);
      if (g === 'late') late += 1;
      else if (g === 'today') soon += 1;
      if (t.priority === 'URGENT' || t.priority === 'HIGH') high += 1;
    }
    return { open, late, soon, high, done };
  }, [rawTasks]);

  const toggleLens = (next: QuickTaskLens) => {
    setLens((prev) => (prev === next ? 'all' : next));
  };

  return (
    <div className={`${styles.page} ${view === 'board' ? styles.pageBoard : styles.pageList}`}>
      {/* Thanh đầu trang gộp gọn, đứng yên tuyệt đối khi chuyển đổi Danh sách ↔ Bảng */}
      <header className={styles.headerBand}>
        <div className={styles.topRow}>
          <div className={styles.titleGroup}>
            <h1 className={styles.pageTitle}>{inside ? 'Công việc' : 'Tất cả việc'}</h1>

            {(stats.open > 0 || stats.done > 0) && (
              <div className={styles.summaryStrip} aria-label="Tổng quan nhanh công việc">
                <button
                  type="button"
                  className={`${styles.statPill} ${lens === 'all' ? styles.statPillActive : ''}`}
                  onClick={() => setLens('all')}
                >
                  <span className={`${styles.dot} ${styles.dotOpen}`} aria-hidden="true" />
                  <span>Đang chờ</span>
                  <span className={styles.statNum}>{stats.open}</span>
                </button>

                {stats.late > 0 && (
                  <button
                    type="button"
                    className={`${styles.statPill} ${styles.statPillLate} ${lens === 'late' ? styles.statPillActive : ''}`}
                    onClick={() => toggleLens('late')}
                  >
                    <span className={`${styles.dot} ${styles.dotLate}`} aria-hidden="true" />
                    <span>Quá hạn</span>
                    <span className={styles.statNum}>{stats.late}</span>
                  </button>
                )}

                {stats.soon > 0 && (
                  <button
                    type="button"
                    className={`${styles.statPill} ${styles.statPillSoon} ${lens === 'today' ? styles.statPillActive : ''}`}
                    onClick={() => toggleLens('today')}
                  >
                    <span className={`${styles.dot} ${styles.dotSoon}`} aria-hidden="true" />
                    <span>Hôm nay & mai</span>
                    <span className={styles.statNum}>{stats.soon}</span>
                  </button>
                )}

                {stats.high > 0 && (
                  <button
                    type="button"
                    className={`${styles.statPill} ${lens === 'high' ? styles.statPillActive : ''}`}
                    onClick={() => toggleLens('high')}
                  >
                    <span className={`${styles.dot} ${styles.dotHigh}`} aria-hidden="true" />
                    <span>Ưu tiên cao</span>
                    <span className={styles.statNum}>{stats.high}</span>
                  </button>
                )}

                {stats.done > 0 && view === 'list' && (
                  <button
                    type="button"
                    className={`${styles.statPill} ${styles.statPillDone} ${lens === 'done' ? styles.statPillActive : ''}`}
                    onClick={() => toggleLens('done')}
                  >
                    <span className={`${styles.dot} ${styles.dotDone}`} aria-hidden="true" />
                    <span>Đã xong</span>
                    <span className={styles.statNum}>{stats.done}</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {inside && <ViewTabs options={views} value={view} onChange={setView} label="Cách xem" />}
        </div>

        <div className={styles.toolbar} role="search">
          <div className={styles.searchWrap}>
            <Search size={14} className={styles.searchIcon} aria-hidden="true" />
            <input
              className={styles.searchInput}
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Tìm theo tên việc hoặc các bước…"
              aria-label="Tìm việc"
            />
            {q && (
              <button type="button" className={styles.clearBtn} onClick={() => setQ('')} aria-label="Xoá từ khoá tìm kiếm">
                <X size={13} />
              </button>
            )}
          </div>

          {!inside && (
            <select
              className={styles.select}
              value={filterSpace}
              onChange={(e) => setFilterSpace(e.target.value)}
              aria-label="Lọc theo Không gian"
            >
              <option value="">Mọi Không gian</option>
              {spaces
                .filter((s) => !s.archivedAt)
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.icon} {s.name}
                  </option>
                ))}
            </select>
          )}

          <select
            className={styles.select}
            value={prioF}
            onChange={(e) => setPrioF(e.target.value)}
            aria-label="Lọc theo ưu tiên"
          >
            <option value="">Mọi ưu tiên</option>
            {PRIO_OPTIONS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>

          <div className={styles.rightTools}>
            {view === 'list' ? (
              <button type="button" className={styles.toolBtn} aria-pressed={selecting} onClick={() => setSelecting((v) => !v)}>
                <CheckSquare size={14} aria-hidden="true" />
                {selecting ? 'Thôi chọn' : 'Chọn nhiều'}
              </button>
            ) : (
              <span className={styles.canvasHint}>
                <Hand size={13} aria-hidden="true" />
                Kéo nền trống để di chuyển · Ctrl + lăn chuột để thu phóng
              </span>
            )}
          </div>
        </div>
      </header>

      {view === 'list' ? (
        <div className={styles.listViewport}>
          <div className={styles.listInner}>
            <TaskList
              onOpen={setOpenId}
              spaceId={effectiveSpaceId}
              query={q}
              priorityFilter={prioF}
              lens={lens}
              canAdd={canAdd}
              selecting={selecting}
            />
          </div>
        </div>
      ) : (
        <div className={styles.boardViewport}>
          <KanbanScreen onOpen={setOpenId} query={q} priorityFilter={prioF} lens={lens} />
        </div>
      )}

      {openId && <ObjectDetailDrawer objectId={openId} onClose={() => setOpenId(null)} onSelectObject={(id) => setOpenId(id)} />}
    </div>
  );
}

export default function TasksPage() {
  return (
    <Suspense fallback={<Skeleton height={300} />}>
      <TasksInner />
    </Suspense>
  );
}
