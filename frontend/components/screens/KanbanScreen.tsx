'use client';

import React, { useState } from 'react';
import { useObjects, useTrashWithUndo } from '@/hooks/useObjects';
import { shortTitle, useUndo } from '@/components/undo/UndoProvider';
import { moveKanbanCard } from '@/lib/views-api';
import { useMoveKanbanCard } from '@/hooks/useViews';
import { useScope } from '@/lib/scope-context';
import { useColumns } from '@/hooks/useColumns';
import ColumnEditor from '@/components/tasks/ColumnEditor';
import type { TaskColumn } from '@/lib/columns-api';
import { updateObjectLifecycle, type TaskStatus } from '@/lib/objects-api';
import KanbanBoard, { type BoardPlace } from '@/components/views/KanbanBoard';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import styles from './Kanban.module.css';

/** Đặt thẻ vào một chỗ; hai thẻ kề đã đổi cột hoặc bị xoá thì đặt cuối cột; cột đã bị xoá thì về cột đầu của nhóm. */
const place = (objectId: string, p: BoardPlace) =>
  moveKanbanCard({ objectId, ...p })
    .catch(() => moveKanbanCard({ objectId, status: p.status, ...(p.columnId && { columnId: p.columnId }) }))
    .catch(() => moveKanbanCard({ objectId, status: p.status }));

/**
 * Tab «Bảng» của khu Công việc: các cột tự đặt của Không gian, gom theo nhóm (QD-49); «Sửa cột» để thêm, đổi tên,
 * xếp lại, xoá cột. Thêm việc ngay trong cột (ô gõ như nói, việc vào đúng cột).
 * Xoá thẻ là xoá ngay, không hỏi; thông báo có «Hoàn tác». Kéo thẻ cũng hoàn tác được bằng ↶ hoặc Ctrl+Z
 * (plan/12 «Xoá, hoàn tác và chia sẻ»).
 */
export default function KanbanScreen() {
  const { spaceId: selectedSpaceId, space } = useScope();
  const canAdd = !!selectedSpaceId && !!space;
  const [showCancelled, setShowCancelled] = useState(false);
  const [selectedDrawerId, setSelectedDrawerId] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ group?: TaskStatus } | null>(null);
  const { data: columns = [], isLoading: columnsLoading } = useColumns(selectedSpaceId);

  const { data: tasks = [], isLoading } = useObjects({
    type: 'TASK',
    plain: true,
    spaceId: selectedSpaceId,
  });

  // Kéo thẻ: đổi cột và giữ thứ tự
  const moveMutation = useMoveKanbanCard();
  const trashWithUndo = useTrashWithUndo();
  const history = useUndo();

  const handleMove = async (p: { taskId: string; column: TaskColumn; beforeId?: string; afterId?: string; from: BoardPlace }) => {
    const to: BoardPlace = { status: p.column.group, columnId: p.column.id, beforeId: p.beforeId, afterId: p.afterId };
    const res = await moveMutation.mutateAsync({ objectId: p.taskId, ...to });
    const name = shortTitle(tasks.find((t) => t.id === p.taskId)?.title ?? res.title);
    // Xong một việc lặp lại thì máy chủ sinh lần sau: hoàn tác cũng bỏ lần đó
    const spawned = res.nextOccurrenceId;
    history?.push({
      label: p.from.columnId === p.column.id ? `Đổi chỗ «${name}»` : `Chuyển «${name}» sang «${shortTitle(p.column.name)}»`,
      undo: async () => {
        await place(p.taskId, p.from);
        if (spawned) await updateObjectLifecycle(spawned, 'TRASH').catch(() => undefined);
      },
      redo: () => place(p.taskId, to),
    });
  };

  return (
    <div className={styles.container}>
      <div className={styles.headerToolbar}>
        <div className={styles.actions}>
          {canAdd && (
            <Button variant="outline" onClick={() => setEditing({})} title="Thêm, đổi tên, xếp lại, xoá cột của Bảng">
              Sửa cột
            </Button>
          )}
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
        {isLoading || columnsLoading ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px' }}>
            <Skeleton height="350px" />
            <Skeleton height="350px" />
            <Skeleton height="350px" />
          </div>
        ) : (
          <KanbanBoard
            tasks={tasks}
            columns={columns}
            onEditColumns={canAdd ? (group) => setEditing({ group }) : undefined}
            onMove={handleMove}
            onTaskDeleted={(task) => void trashWithUndo(task)}
            addSpaceId={canAdd ? selectedSpaceId : undefined}
            onSelectTask={(task) => setSelectedDrawerId(task.id)}
            showCancelled={showCancelled}
          />
        )}
      </div>

      {canAdd && selectedSpaceId && (
        <ColumnEditor spaceId={selectedSpaceId} open={!!editing} focusGroup={editing?.group} onClose={() => setEditing(null)} />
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
