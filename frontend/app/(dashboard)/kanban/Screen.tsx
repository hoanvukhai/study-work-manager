'use client';

import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useObjects, useUpdateObjectLifecycle } from '@/hooks/useObjects';
import { useMoveKanbanCard } from '@/hooks/useViews';
import { useSpaces } from '@/hooks/useSpaces';
import { AppObject, TaskStatus } from '@/lib/objects-api';
import KanbanBoard from '@/components/views/KanbanBoard';
import CreateObjectModal from '@/components/objects/CreateObjectModal';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import { useBlockedIds } from '@/hooks/usePlanning';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { KanbanSquare, Plus } from 'lucide-react';
import styles from './Kanban.module.css';

export default function KanbanScreen({ embedded = false, fixedSpaceId }: { embedded?: boolean; fixedSpaceId?: string }) {
  const queryClient = useQueryClient();
  const { addToast } = useToast();

  const [pickedSpaceId, setSelectedSpaceId] = useState<string>('');
  const selectedSpaceId = fixedSpaceId ?? pickedSpaceId;
  const [showCancelled, setShowCancelled] = useState(false);
  const blockedIds = useBlockedIds();
  const [selectedDrawerId, setSelectedDrawerId] = useState<string | null>(null);

  const { data: spacesData = [] } = useSpaces();
  const spaces = spacesData.filter(s => !s.archivedAt);

  const { data: tasks = [], isLoading } = useObjects({
    type: 'TASK',
    spaceId: selectedSpaceId || undefined,
  });

  // Kéo thẻ: đổi cột + giữ thứ tự; sang cột Xong chỉ hiện toast mời đúc kết, không bật hộp thoại chắn màn hình
  const moveMutation = useMoveKanbanCard({ reflectionMode: 'toast' });
  const updateLifecycleMutation = useUpdateObjectLifecycle();

  // Modals state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createInitialStatus, setCreateInitialStatus] = useState<TaskStatus>('TODO');

  // Confirm delete dialog state
  const [taskToDelete, setTaskToDelete] = useState<AppObject | null>(null);

  const handleMove = (p: { taskId: string; status: TaskStatus; beforeId?: string; afterId?: string }) =>
    moveMutation.mutateAsync({ objectId: p.taskId, status: p.status, beforeId: p.beforeId, afterId: p.afterId });

  const handleConfirmDelete = () => {
    if (!taskToDelete) return;
    const task = taskToDelete;
    setTaskToDelete(null);

    // Call soft delete / TRASH on backend (Fixing BUG-02)
    updateLifecycleMutation.mutate(
      { id: task.id, action: 'TRASH' },
      {
        onSuccess: () => {
          addToast({
            title: 'Đã chuyển vào Thùng rác',
            description: `Công việc "${task.title}" đã được đưa vào Thùng rác.`,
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
            description: 'Không thể xoá công việc.',
            variant: 'danger',
          });
        },
      },
    );
  };

  const handleAddTaskInColumn = (status: TaskStatus) => {
    setCreateInitialStatus(status);
    setShowCreateModal(true);
  };

  return (
    <div className={styles.container}>
      {/* Header toolbar */}
      <div className={styles.headerToolbar}>
{!embedded && (
        <div className={styles.titleArea}>
          <div className={styles.titleIcon}>
            <KanbanSquare size={20} />
          </div>
          <div>
            <h1 className={styles.titleText}>Bảng việc Kanban</h1>
            <p className={styles.subtitle}>
              Kéo thả các thẻ công việc để chuyển đổi trạng thái tiến độ
            </p>
          </div>
        </div>
)}

        {/* Space Filter & Add Button */}
        <div className={styles.actions}>
          <div style={{ width: '220px' }}>
            <Select
              value={selectedSpaceId}
              onChange={e => setSelectedSpaceId(e.target.value)}
            >
              <option value="">-- Tất cả Không gian --</option>
              {spaces.map(s => (
                <option key={s.id} value={s.id}>
                  {s.icon} {s.name}
                </option>
              ))}
            </Select>
          </div>

          <Button
            variant={showCancelled ? 'secondary' : 'outline'}
            onClick={() => setShowCancelled(!showCancelled)}
            title="Bật/tắt hiển thị cột công việc đã hủy"
          >
            {showCancelled ? 'Ẩn cột Đã hủy' : 'Hiện cột Đã hủy'}
          </Button>

          <Button
            variant="primary"
            onClick={() => {
              setCreateInitialStatus('TODO');
              setShowCreateModal(true);
            }}
          >
            <Plus size={16} /> Thêm công việc
          </Button>
        </div>
      </div>

      {/* Board */}
      <div className={styles.boardContainer}>
        {isLoading ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px' }}>
            <Skeleton height="350px" />
            <Skeleton height="350px" />
            <Skeleton height="350px" />
          </div>
        ) : tasks.length === 0 && !selectedSpaceId ? (
          <EmptyState
            icon={<KanbanSquare size={36} />}
            title="Chưa có công việc nào"
            description="Hãy tạo công việc mới để bắt đầu quản lý tiến độ trên bảng Kanban."
            action={
              <Button
                variant="primary"
                onClick={() => {
                  setCreateInitialStatus('TODO');
                  setShowCreateModal(true);
                }}
              >
                <Plus size={16} /> Tạo công việc đầu tiên
              </Button>
            }
          />
        ) : (
          <KanbanBoard
            blockedIds={blockedIds}
            tasks={tasks}
            onMove={handleMove}
            onTaskDeleted={task => setTaskToDelete(task)}
            onAddTask={handleAddTaskInColumn}
            onSelectTask={task => setSelectedDrawerId(task.id)}
            showCancelled={showCancelled}
          />
        )}
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <CreateObjectModal
          spaceId={selectedSpaceId || undefined}
          initialType="TASK"
          initialStatus={createInitialStatus}
          onClose={() => setShowCreateModal(false)}
          onCreated={() => {
            queryClient.invalidateQueries({ queryKey: ['objects'] });
            addToast({
              title: 'Thành công',
              description: 'Đã tạo công việc mới.',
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

      {/* Confirm Delete Dialog */}
      <ConfirmDialog
        open={Boolean(taskToDelete)}
        title="Xoá công việc?"
        description={`Bạn có chắc muốn chuyển công việc "${taskToDelete?.title}" vào Thùng rác? Bạn có thể khôi phục lại sau.`}
        confirmLabel="Chuyển vào Thùng rác"
        variant="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setTaskToDelete(null)}
      />
    </div>
  );
}
