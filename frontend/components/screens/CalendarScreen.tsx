'use client';

import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useObjects, useUpdateObject } from '@/hooks/useObjects';
import { useScope } from '@/lib/scope-context';
import { useCalendar } from '@/hooks/useViews';
import { AppObject } from '@/lib/objects-api';
import WeeklyCalendar from '@/components/views/WeeklyCalendar';
import ScheduleSuggestions from '@/components/planning/ScheduleSuggestions';
import CreateObjectModal from '@/components/objects/CreateObjectModal';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { Calendar as CalendarIcon, Plus } from 'lucide-react';
import styles from './CalendarPage.module.css';

export default function CalendarScreen({ embedded = false }: { embedded?: boolean }) {
  const queryClient = useQueryClient();
  const { addToast } = useToast();

  const { spaceId: selectedSpaceId, space } = useScope();
  // Chỉ thêm được bên trong một Không gian (plan/12 7.3)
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

  // Filter tasks & events that have dueDate or startAt
  const calendarItems = objects.filter(o => o.dueDate || o.startAt);

  // Modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [targetDateStr, setTargetDateStr] = useState<string>('');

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

  const handleAddTaskOnDate = (dateStr: string) => {
    setTargetDateStr(dateStr);
    setShowCreateModal(true);
  };

  return (
    <div className={styles.container}>
      {/* Header toolbar */}
      <div className={styles.headerToolbar}>
{!embedded && (
        <div className={styles.titleArea}>
          <div className={styles.titleIcon}>
            <CalendarIcon size={20} />
          </div>
          <div>
            <h1 className={styles.titleText}>Lịch trình theo tuần</h1>
            <p className={styles.subtitle}>
              Theo dõi hạn chót và lịch trình công việc trực quan 7 ngày
            </p>
          </div>
        </div>
)}

        {/* Space Filter & Add Button */}
        <div className={styles.actions}>
          {canAdd && (
          <Button
            variant="primary"
            onClick={() => {
              setTargetDateStr('');
              setShowCreateModal(true);
            }}
          >
            <Plus size={16} /> Thêm việc vào lịch
          </Button>
          )}
        </div>
      </div>

      <ScheduleSuggestions />

      {/* Calendar view */}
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
          onTaskUpdated={handleTaskUpdated}
          onAddTaskOnDate={canAdd ? handleAddTaskOnDate : undefined}
          onSelectTask={task => setSelectedDrawerId(task.id)}
        />
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <CreateObjectModal
          spaceId={selectedSpaceId}
          initialDueDate={targetDateStr || undefined}
          initialType="TASK"
          onClose={() => setShowCreateModal(false)}
          onCreated={() => {
            queryClient.invalidateQueries({ queryKey: ['objects'] });
            queryClient.invalidateQueries({ queryKey: ['calendar'] });
            addToast({
              title: 'Thành công',
              description: 'Đã thêm công việc vào lịch trình.',
              variant: 'success',
            });
          }}
        />
      )}

      {/* Detail Drawer */}
      {selectedDrawerId && (
        <ObjectDetailDrawer
          objectId={selectedDrawerId}
          onClose={() => setSelectedDrawerId(null)}
          onSelectObject={id => setSelectedDrawerId(id)}
        />
      )}
    </div>
  );
}
