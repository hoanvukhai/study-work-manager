'use client';

import React, { useState } from 'react';
import { useObjects, useUpdateObjectLifecycle } from '@/hooks/useObjects';
import { useMoveKanbanCard } from '@/hooks/useViews';
import { useScope } from '@/lib/scope-context';
import { useAuth } from '@/lib/auth-context';
import { AppObject, TaskStatus } from '@/lib/objects-api';
import KanbanBoard from '@/components/views/KanbanBoard';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import { useCapture } from '@/components/capture/CaptureProvider';
import { useBlockedIds } from '@/hooks/usePlanning';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import styles from './Kanban.module.css';

/**
 * Tab «Bảng» của khu Công việc. Thêm việc dùng chung hộp ＋ Thêm (dấu ＋ ở mỗi cột điền sẵn trạng thái của cột).
 * Người chỉ xem không thêm, không kéo thả được; chỉ chủ của việc mới thấy nút xoá.
 */
export default function KanbanScreen() {
  const { addToast } = useToast();
  const { user } = useAuth();
  const capture = useCapture();
  const { spaceId: selectedSpaceId, space } = useScope();
  const readOnly = space?.role === 'VIEWER';
  const canAdd = !!selectedSpaceId && !readOnly;
  const [showCancelled, setShowCancelled] = useState(false);
  const blockedIds = useBlockedIds();
  const [selectedDrawerId, setSelectedDrawerId] = useState<string | null>(null);

  const { data: tasks = [], isLoading } = useObjects({
    type: 'TASK',
    plain: true,
    spaceId: selectedSpaceId,
  });

  // Kéo thẻ: đổi cột và giữ thứ tự
  const moveMutation = useMoveKanbanCard();
  const updateLifecycleMutation = useUpdateObjectLifecycle();

  // Confirm delete dialog state
  const [taskToDelete, setTaskToDelete] = useState<AppObject | null>(null);

  const handleMove = (p: { taskId: string; status: TaskStatus; beforeId?: string; afterId?: string }) =>
    moveMutation.mutateAsync({ objectId: p.taskId, status: p.status, beforeId: p.beforeId, afterId: p.afterId });

  const handleConfirmDelete = () => {
    if (!taskToDelete) return;
    const task = taskToDelete;
    setTaskToDelete(null);

    updateLifecycleMutation.mutate(
      { id: task.id, action: 'TRASH' },
      {
        onSuccess: () => {
          addToast({
            title: 'Đã chuyển vào Thùng rác',
            description: `Việc "${task.title}" đã được đưa vào Thùng rác.`,
            variant: 'info',
            action: {
              label: 'Hoàn tác',
              onClick: () => {
                updateLifecycleMutation.mutate({ id: task.id, action: 'RESTORE' });
              },
            },
          });
        },
        onError: () => {
          addToast({
            title: 'Lỗi',
            description: 'Không thể xoá việc.',
            variant: 'danger',
          });
        },
      },
    );
  };

  return (
    <div className={styles.container}>
      <div className={styles.headerToolbar}>
        <div className={styles.actions}>
          <Button
            variant={showCancelled ? 'secondary' : 'outline'}
            onClick={() => setShowCancelled(!showCancelled)}
            title="Bật/tắt hiển thị cột việc đã huỷ"
          >
            {showCancelled ? 'Ẩn cột Đã huỷ' : 'Hiện cột Đã huỷ'}
          </Button>
        </div>
      </div>

      <div className={styles.boardContainer}>
        {isLoading ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px' }}>
            <Skeleton height="350px" />
            <Skeleton height="350px" />
            <Skeleton height="350px" />
          </div>
        ) : (
          <KanbanBoard
            blockedIds={blockedIds}
            tasks={tasks}
            readOnly={readOnly}
            onMove={handleMove}
            onTaskDeleted={readOnly ? undefined : (task) => setTaskToDelete(task)}
            canDelete={(task) => !task.user || task.user.id === user?.id}
            onAddTask={canAdd ? (status) => capture.open({ type: 'TASK', spaceId: selectedSpaceId, status }) : undefined}
            onSelectTask={(task) => setSelectedDrawerId(task.id)}
            showCancelled={showCancelled}
          />
        )}
      </div>

      {selectedDrawerId && (
        <ObjectDetailDrawer
          objectId={selectedDrawerId}
          onClose={() => setSelectedDrawerId(null)}
          onSelectObject={(id) => setSelectedDrawerId(id)}
        />
      )}

      <ConfirmDialog
        open={Boolean(taskToDelete)}
        title="Xoá việc?"
        description={`Chuyển việc "${taskToDelete?.title}" vào Thùng rác? Bạn có thể khôi phục lại sau.`}
        confirmLabel="Chuyển vào Thùng rác"
        variant="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setTaskToDelete(null)}
      />
    </div>
  );
}
