'use client';

import React, { Suspense, useState } from 'react';
import PageHead from '@/components/layout/PageHead';
import ViewTabs, { useViewParam } from '@/components/layout/ViewTabs';
import TaskList, { type TaskScope } from '@/components/tasks/TaskList';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import { useCapture } from '@/components/capture/CaptureProvider';
import { useScope } from '@/lib/scope-context';
import { toolOn } from '@/lib/tools';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import KanbanScreen from '@/components/screens/KanbanScreen';

function TasksInner() {
  const { space, spaceId, courseId } = useScope();
  const boardOn = !space || toolOn(space.settings, 'enableKanban');
  const views = [
    { value: 'list', label: 'Danh sách' },
    ...(boardOn ? [{ value: 'board', label: 'Bảng' }] : []),
    { value: 'spawned', label: 'Từ việc học' },
  ];
  const [view, setView] = useViewParam(views);
  const [openId, setOpenId] = useState<string | null>(null);
  const capture = useCapture();
  const [q, setQ] = useState('');
  const [scope, setScope] = useState<TaskScope>('all');
  const canAdd = !space || space.role !== 'VIEWER';

  return (
    <div>
      <PageHead title="Việc" sub="Mọi việc cần làm, kể cả bài tập của môn học.">
        <ViewTabs options={views} value={view} onChange={setView} label="Cách xem" />
        {canAdd && (
          <Button variant="primary" onClick={() => capture.open({ type: 'TASK', spaceId, courseId })}>
            ＋ Thêm việc
          </Button>
        )}
      </PageHead>
      {view !== 'board' && (
        <>
          <div className="filter-bar" role="search">
            <input className="filter-input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm việc…" aria-label="Tìm việc" />
            <select className="filter-select" value={scope} onChange={(e) => setScope(e.target.value as TaskScope)} aria-label="Phạm vi">
              <option value="all">Việc của tôi</option>
              <option value="mine">Được giao cho tôi</option>
              {!spaceId && <option value="unassigned">Chưa xếp vào Không gian</option>}
            </select>
          </div>
          <TaskList onOpen={setOpenId} spaceId={spaceId} courseId={courseId} scope={scope} query={q} spawned={view === 'spawned'} />
        </>
      )}
      {view === 'board' && <KanbanScreen embedded />}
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
