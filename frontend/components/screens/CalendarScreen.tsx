'use client';

import React, { useState } from 'react';
import { useUpdateObject } from '@/hooks/useObjects';
import { useScope } from '@/lib/scope-context';
import { useCalendar } from '@/hooks/useViews';
import { AppObject } from '@/lib/objects-api';
import { localInputToIso } from '@/lib/datetime';
import WeeklyCalendar from '@/components/views/WeeklyCalendar';
import ScheduleSuggestions from '@/components/planning/ScheduleSuggestions';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import { useCapture } from '@/components/capture/CaptureProvider';
import { Skeleton } from '@/components/ui/Skeleton';
import styles from './CalendarPage.module.css';

/**
 * Tab «Lịch» của khu Thời gian (trong) và trang Lịch mọi Không gian (ngoài).
 * Thêm dùng chung hộp ＋ Thêm (dấu ＋ ở một ngày điền sẵn hạn 09:00); ở ngoài không thêm được (plan/12 7.3).
 * Gợi ý xếp lịch chỉ có bên trong và chỉ xếp việc của Không gian đó.
 */
export default function CalendarScreen() {
  const { spaceId: selectedSpaceId, space } = useScope();
  const capture = useCapture();
  const canAdd = !!selectedSpaceId && space?.role !== 'VIEWER';
  const [selectedDrawerId, setSelectedDrawerId] = useState<string | null>(null);

  // Lấy theo khoảng ngày (±1 năm) thay vì mọi mục: danh sách mục bị cắt ở 500, lấy hết thì có thể mất sự kiện
  const range = React.useMemo(() => {
    const day = 24 * 3600 * 1000;
    const base = new Date();
    base.setHours(0, 0, 0, 0);
    return { from: new Date(base.getTime() - 180 * day).toISOString(), to: new Date(base.getTime() + 365 * day).toISOString() };
  }, []);
  const { data: objects = [], isLoading } = useCalendar({ ...range, spaceId: selectedSpaceId });

  const updateObjectMutation = useUpdateObject();

  const calendarItems = objects.filter((o) => o.dueDate || o.startAt);

  const handleTaskUpdated = (updated: AppObject) => {
    updateObjectMutation.mutate({
      id: updated.id,
      payload: {
        status: updated.status,
        title: updated.title,
        dueDate: updated.dueDate,
        startAt: updated.startAt,
        endAt: updated.endAt,
      },
    });
  };

  const handleAddTaskOnDate = (dateStr: string) =>
    capture.open({ type: 'TASK', spaceId: selectedSpaceId, dueDate: localInputToIso(`${dateStr}T09:00`) ?? undefined });

  return (
    <div className={styles.container}>
      {canAdd && <ScheduleSuggestions spaceId={selectedSpaceId} />}

      {isLoading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '12px' }}>
          {Array.from({ length: 7 }).map((_, i) => (
            <Skeleton key={i} height="360px" />
          ))}
        </div>
      ) : (
        <WeeklyCalendar
          showSpace={!selectedSpaceId}
          tasks={calendarItems}
          onTaskUpdated={space?.role === 'VIEWER' ? () => undefined : handleTaskUpdated}
          onAddTaskOnDate={canAdd ? handleAddTaskOnDate : undefined}
          onSelectTask={(task) => setSelectedDrawerId(task.id)}
        />
      )}

      {selectedDrawerId && (
        <ObjectDetailDrawer
          objectId={selectedDrawerId}
          onClose={() => setSelectedDrawerId(null)}
          onSelectObject={(id) => setSelectedDrawerId(id)}
        />
      )}
    </div>
  );
}
