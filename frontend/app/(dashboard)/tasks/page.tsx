'use client';

import React, { Suspense, useState } from 'react';
import PageHead from '@/components/layout/PageHead';
import ViewTabs, { useViewParam } from '@/components/layout/ViewTabs';
import TaskList, { type TaskScope } from '@/components/tasks/TaskList';
import { useSpaces } from '@/hooks/useSpaces';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import { useCapture } from '@/components/capture/CaptureProvider';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import KanbanScreen from '../kanban/Screen';
import CalendarScreen from '../calendar/Screen';

const VIEWS = [
  { value: 'list', label: 'Danh sách' },
  { value: 'board', label: 'Bảng' },
  { value: 'cal', label: 'Lịch' },
];

function TasksInner() {
  const [view, setView] = useViewParam(VIEWS);
  const [openId, setOpenId] = useState<string | null>(null);
  const capture = useCapture();
  const { data: spaces = [] } = useSpaces();
  const [q, setQ] = useState('');
  const [spaceId, setSpaceId] = useState('');
  const [scope, setScope] = useState<TaskScope>('all');

  return (
    <div>
      <PageHead title="Việc" sub="Mọi việc cần làm, xem theo danh sách, bảng hoặc lịch.">
        <ViewTabs options={VIEWS} value={view} onChange={setView} label="Cách xem" />
        <Button variant="primary" onClick={() => capture.open({ type: 'TASK' })}>
          ＋ Thêm việc
        </Button>
      </PageHead>
      {view === 'list' && (
        <>
          <div className="filter-bar" role="search">
            <input className="filter-input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm việc…" aria-label="Tìm việc" />
            <select className="filter-select" value={spaceId} onChange={(e) => setSpaceId(e.target.value)} aria-label="Lọc theo Không gian">
              <option value="">Mọi Không gian</option>
              {spaces.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.icon} {s.name}
                </option>
              ))}
            </select>
            <select className="filter-select" value={scope} onChange={(e) => setScope(e.target.value as TaskScope)} aria-label="Phạm vi">
              <option value="all">Việc của tôi</option>
              <option value="mine">Được giao cho tôi</option>
              <option value="unassigned">Chưa xếp vào Không gian</option>
            </select>
          </div>
          <TaskList onOpen={setOpenId} spaceId={spaceId || undefined} scope={scope} query={q} />
        </>
      )}
      {view === 'board' && <KanbanScreen embedded />}
      {view === 'cal' && <CalendarScreen embedded />}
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
