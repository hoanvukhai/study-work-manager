'use client';

import React, { Suspense, useEffect, useState } from 'react';
import PageHead from '@/components/layout/PageHead';
import ViewTabs, { useViewParam } from '@/components/layout/ViewTabs';
import TaskList from '@/components/tasks/TaskList';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import { useScope } from '@/lib/scope-context';
import { Skeleton } from '@/components/ui/Skeleton';
import KanbanScreen from '@/components/screens/KanbanScreen';
import TaskSheet from '@/components/tasks/TaskSheet';
import TaskTimeline from '@/components/tasks/TaskTimeline';

function TasksInner() {
  const { space, spaceId, spaces, level } = useScope();
  const inside = level === 'inside';
  const views = [
    { value: 'list', label: 'Danh sách' },
    { value: 'board', label: 'Bảng' },
    // Bảng tính (24/11): sửa ngay trong ô, xếp, lọc, chọn nhiều
    ...(inside ? [{ value: 'sheet', label: 'Bảng tính' }] : []),
    // Dòng thời gian (24/11): thanh từ ngày bắt đầu tới hạn, kéo để dời
    ...(inside ? [{ value: 'timeline', label: 'Dòng thời gian' }] : []),
  ];
  const [viewRaw, setView] = useViewParam(views);
  const view = inside ? viewRaw : 'list';
  const [openId, setOpenId] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [filterSpace, setFilterSpace] = useState('');
  // Chọn nhiều việc (24/11): chỉ ở Danh sách; đổi cách xem thì thôi chọn
  const [selecting, setSelecting] = useState(false);
  useEffect(() => setSelecting(false), [view]);
  // Thêm việc chỉ ở trong một Không gian (plan/12 7.3)
  const canAdd = inside && !!space;

  return (
    <div>
      <PageHead title={inside ? 'Công việc' : 'Tất cả việc'} sub={inside ? 'Việc cần làm trong Không gian này.' : 'Việc từ mọi Không gian của bạn.'}>
        {inside && <ViewTabs options={views} value={view} onChange={setView} label="Cách xem" />}
      </PageHead>
      {view === 'list' && (
        <>
          <div className="filter-bar" role="search">
            <input className="filter-input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm việc…" aria-label="Tìm việc" />
            {!inside && (
              <select className="filter-select" value={filterSpace} onChange={(e) => setFilterSpace(e.target.value)} aria-label="Lọc theo Không gian">
                <option value="">Mọi Không gian</option>
                {spaces.filter((s) => !s.archivedAt).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.icon} {s.name}
                  </option>
                ))}
              </select>
            )}
            <button type="button" className="filter-btn" aria-pressed={selecting} onClick={() => setSelecting((v) => !v)}>
              {selecting ? 'Thôi chọn' : 'Chọn nhiều'}
            </button>
          </div>
          <TaskList onOpen={setOpenId} spaceId={inside ? spaceId : filterSpace || undefined} query={q} canAdd={canAdd} selecting={selecting} />
        </>
      )}
      {view === 'board' && <KanbanScreen />}
      {view === 'sheet' && <TaskSheet onOpen={setOpenId} />}
      {view === 'timeline' && <TaskTimeline onOpen={setOpenId} />}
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
