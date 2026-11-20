'use client';

import React, { Suspense, useState } from 'react';
import PageHead from '@/components/layout/PageHead';
import ViewTabs, { useViewParam } from '@/components/layout/ViewTabs';
import TaskList, { type TaskScope } from '@/components/tasks/TaskList';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import { useCapture } from '@/components/capture/CaptureProvider';
import { useScope } from '@/lib/scope-context';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import KanbanScreen from '@/components/screens/KanbanScreen';

function TasksInner() {
  const { space, spaceId, spaces, level } = useScope();
  const inside = level === 'inside';
  const views = [
    { value: 'list', label: 'Danh sách' },
    { value: 'board', label: 'Bảng' },
  ];
  const [viewRaw, setView] = useViewParam(views);
  const view = inside ? viewRaw : 'list';
  const [openId, setOpenId] = useState<string | null>(null);
  const capture = useCapture();
  const [q, setQ] = useState('');
  const [scope, setScope] = useState<TaskScope>('all');
  const [filterSpace, setFilterSpace] = useState('');
  // Thêm việc chỉ ở trong một Không gian (plan/12 7.3)
  const canAdd = inside && space?.role !== 'VIEWER';

  return (
    <div>
      <PageHead title={inside ? 'Việc' : 'Tất cả việc'} sub={inside ? 'Việc cần làm trong Không gian này.' : 'Việc từ mọi Không gian của bạn.'}>
        {inside && <ViewTabs options={views} value={view} onChange={setView} label="Cách xem" />}
        {canAdd && (
          <Button variant="primary" onClick={() => capture.open({ type: 'TASK', spaceId })}>
            ＋ Thêm việc
          </Button>
        )}
      </PageHead>
      {view !== 'board' && (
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
            <select className="filter-select" value={scope} onChange={(e) => setScope(e.target.value as TaskScope)} aria-label="Phạm vi">
              <option value="all">Việc của tôi</option>
              <option value="mine">Được giao cho tôi</option>
            </select>
          </div>
          <TaskList onOpen={setOpenId} spaceId={inside ? spaceId : filterSpace || undefined} scope={scope} query={q} />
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
