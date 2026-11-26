'use client';

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { CalendarRange, CheckSquare, Eye, EyeOff, GanttChart, Kanban, List, Search, Table2, X } from 'lucide-react';
import PageHead from '@/components/layout/PageHead';
import ViewTabs, { useViewParam } from '@/components/layout/ViewTabs';
import TaskList, { type QuickTaskLens } from '@/components/tasks/TaskList';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import { useScope } from '@/lib/scope-context';
import { useObjects } from '@/hooks/useObjects';
import { dueGroup } from '@/lib/datetime';
import type { Priority } from '@/lib/objects-api';
import { Skeleton } from '@/components/ui/Skeleton';
import KanbanScreen from '@/components/screens/KanbanScreen';
import TaskSheet, { type StatusFilter } from '@/components/tasks/TaskSheet';
import TaskTimeline, { type TimelineScale } from '@/components/tasks/TaskTimeline';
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
    ...(inside ? [{ value: 'sheet', label: 'Bảng tính', icon: <Table2 size={15} /> }] : []),
    ...(inside ? [{ value: 'timeline', label: 'Dòng thời gian', icon: <GanttChart size={15} /> }] : []),
  ];
  const [viewRaw, setView] = useViewParam(views);
  const view = inside ? viewRaw : 'list';

  const [openId, setOpenId] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [filterSpace, setFilterSpace] = useState('');
  const [prioF, setPrioF] = useState('');
  const [statusF, setStatusF] = useState<StatusFilter>('open');
  const [lens, setLens] = useState<QuickTaskLens>('all');

  // Chọn nhiều (Danh sách), Hiện cột Đã huỷ (Bảng), Thang & Hiện đã xong (Dòng thời gian)
  const [selecting, setSelecting] = useState(false);
  const [showCancelledBoard, setShowCancelledBoard] = useState(false);
  const [timelineScale, setTimelineScale] = useState<TimelineScale>('week');
  const [timelineShowDone, setTimelineShowDone] = useState(false);
  const timelineJumpTodayRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    setSelecting(false);
  }, [view]);

  const effectiveSpaceId = inside ? spaceId : filterSpace || undefined;
  const canAdd = inside && !!space;

  // Thống kê nhanh sức khoẻ công việc của phạm vi hiện tại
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
    <div className={styles.page}>
      <PageHead title={inside ? 'Công việc' : 'Tất cả việc'} sub={inside ? 'Theo dõi và xử lý các đầu việc trong Không gian này.' : 'Tổng hợp việc cần làm từ mọi Không gian của bạn.'}>
        {inside && <ViewTabs options={views} value={view} onChange={setView} label="Cách xem" />}
      </PageHead>

      {/* Dải chip chỉ số nhanh (vừa nhìn tổng quan, vừa bấm lọc 1 chạm ở Danh sách & Bảng) */}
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

      {/* Thanh điều khiển thống nhất cho mọi cách xem */}
      <div className={styles.toolbar} role="search">
        <div className={styles.searchWrap}>
          <Search size={15} className={styles.searchIcon} aria-hidden="true" />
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

        {view === 'sheet' && (
          <select
            className={styles.select}
            value={statusF}
            onChange={(e) => setStatusF(e.target.value as StatusFilter)}
            aria-label="Lọc theo trạng thái"
          >
            <option value="open">Đang chờ</option>
            <option value="all">Mọi trạng thái</option>
            <option value="DONE">Đã xong</option>
            <option value="CANCELLED">Đã huỷ</option>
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
          {view === 'list' && (
            <button type="button" className={styles.toolBtn} aria-pressed={selecting} onClick={() => setSelecting((v) => !v)}>
              <CheckSquare size={14} aria-hidden="true" />
              {selecting ? 'Thôi chọn' : 'Chọn nhiều'}
            </button>
          )}

          {view === 'board' && (
            <button
              type="button"
              className={`${styles.toolBtn} ${showCancelledBoard ? styles.toolBtnActive : ''}`}
              onClick={() => setShowCancelledBoard((v) => !v)}
              title="Bật/tắt hiển thị cột việc đã huỷ"
            >
              {showCancelledBoard ? <EyeOff size={14} aria-hidden="true" /> : <Eye size={14} aria-hidden="true" />}
              {showCancelledBoard ? 'Ẩn cột Đã huỷ' : 'Hiện cột Đã huỷ'}
            </button>
          )}

          {view === 'timeline' && (
            <>
              <div className={styles.seg} role="group" aria-label="Thang thời gian">
                {(['week', 'month'] as TimelineScale[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={timelineScale === s}
                    className={timelineScale === s ? styles.segOn : ''}
                    onClick={() => setTimelineScale(s)}
                  >
                    {s === 'week' ? 'Tuần' : 'Tháng'}
                  </button>
                ))}
              </div>
              <label className={styles.checkToggle}>
                <input type="checkbox" checked={timelineShowDone} onChange={(e) => setTimelineShowDone(e.target.checked)} />
                Hiện việc đã xong
              </label>
              <button type="button" className={styles.toolBtn} onClick={() => timelineJumpTodayRef.current?.()}>
                <CalendarRange size={14} aria-hidden="true" />
                Về hôm nay
              </button>
            </>
          )}
        </div>
      </div>

      {view === 'list' && (
        <TaskList
          onOpen={setOpenId}
          spaceId={effectiveSpaceId}
          query={q}
          priorityFilter={prioF}
          lens={lens}
          canAdd={canAdd}
          selecting={selecting}
        />
      )}
      {view === 'board' && <KanbanScreen onOpen={setOpenId} query={q} priorityFilter={prioF} lens={lens} showCancelled={showCancelledBoard} />}
      {view === 'sheet' && <TaskSheet onOpen={setOpenId} query={q} statusFilter={statusF} priorityFilter={prioF} canAdd={canAdd} />}
      {view === 'timeline' && (
        <TaskTimeline
          onOpen={setOpenId}
          query={q}
          priorityFilter={prioF}
          scale={timelineScale}
          showDone={timelineShowDone}
          jumpTodayRef={timelineJumpTodayRef}
        />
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
