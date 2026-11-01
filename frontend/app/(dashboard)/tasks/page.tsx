'use client';

import React, { Suspense, useState } from 'react';
import PageHead from '@/components/layout/PageHead';
import ViewTabs, { useViewParam } from '@/components/layout/ViewTabs';
import TaskList from '@/components/tasks/TaskList';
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

  return (
    <div>
      <PageHead title="Việc" sub="Mọi việc cần làm, xem theo danh sách, bảng hoặc lịch.">
        <ViewTabs options={VIEWS} value={view} onChange={setView} label="Cách xem" />
        <Button variant="primary" onClick={() => capture.open({ type: 'TASK' })}>
          ＋ Thêm việc
        </Button>
      </PageHead>
      {view === 'list' && <TaskList onOpen={setOpenId} />}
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
