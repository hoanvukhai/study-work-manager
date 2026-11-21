'use client';

import React, { useState } from 'react';
import { useObjects, useTrashWithUndo } from '@/hooks/useObjects';
import { useMoveKanbanCard } from '@/hooks/useViews';
import { useScope } from '@/lib/scope-context';
import type { TaskStatus } from '@/lib/objects-api';
import KanbanBoard from '@/components/views/KanbanBoard';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import { useBlockedIds } from '@/hooks/usePlanning';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import styles from './Kanban.module.css';

/**
 * Tab «Bảng» của khu Công việc. Thêm việc ngay trong cột (ô gõ như nói, trạng thái theo cột).
 * Xoá thẻ là xoá ngay, không hỏi; thông báo có «Hoàn tác» (plan/12 «Xoá, hoàn tác và chia sẻ»).
 */
export default function KanbanScreen() {
  const { spaceId: selectedSpaceId, space } = useScope();
  const canAdd = !!selectedSpaceId && !!space;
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
  const trashWithUndo = useTrashWithUndo();

  const handleMove = (p: { taskId: string; status: TaskStatus; beforeId?: string; afterId?: string }) =>
    moveMutation.mutateAsync({ objectId: p.taskId, status: p.status, beforeId: p.beforeId, afterId: p.afterId });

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
            onMove={handleMove}
            onTaskDeleted={(task) => void trashWithUndo(task)}
            addSpaceId={canAdd ? selectedSpaceId : undefined}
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
    </div>
  );
}
