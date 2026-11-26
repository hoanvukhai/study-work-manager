'use client';

import React, { useMemo, useState } from 'react';
import { useCopyWithUndo, useObjects, useTrashWithUndo } from '@/hooks/useObjects';
import { shortTitle, useUndo } from '@/components/undo/UndoProvider';
import { moveKanbanCard } from '@/lib/views-api';
import { useMoveKanbanCard } from '@/hooks/useViews';
import { useScope } from '@/lib/scope-context';
import { useColumns } from '@/hooks/useColumns';
import type { TaskColumn } from '@/lib/columns-api';
import { updateObjectLifecycle } from '@/lib/objects-api';
import { dueGroup } from '@/lib/datetime';
import { fold } from '@/lib/text';
import { stepsText } from '@/lib/steps';
import type { QuickTaskLens } from '@/components/tasks/TaskList';
import KanbanBoard, { type BoardPlace } from '@/components/views/KanbanBoard';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import styles from './Kanban.module.css';

const place = (objectId: string, p: BoardPlace) =>
  moveKanbanCard({ objectId, ...p })
    .catch(() => moveKanbanCard({ objectId, status: p.status, ...(p.columnId && { columnId: p.columnId }) }))
    .catch(() => moveKanbanCard({ objectId, status: p.status }));

interface Props {
  onOpen?: (id: string) => void;
  query?: string;
  priorityFilter?: string;
  lens?: QuickTaskLens;
  showCancelled?: boolean;
}

export default function KanbanScreen({ onOpen, query = '', priorityFilter = '', lens = 'all', showCancelled: controlledCancelled }: Props = {}) {
  const { spaceId: selectedSpaceId, space } = useScope();
  const canAdd = !!selectedSpaceId && !!space;
  const [localCancelled, setLocalCancelled] = useState(false);
  const showCancelled = controlledCancelled !== undefined ? controlledCancelled : localCancelled;
  const standalone = controlledCancelled === undefined && !onOpen;

  const [selectedDrawerId, setSelectedDrawerId] = useState<string | null>(null);
  const openDrawer = onOpen ?? setSelectedDrawerId;

  const { data: columns = [], isLoading: columnsLoading } = useColumns(selectedSpaceId);
  const { data: rawTasks = [], isLoading } = useObjects({
    type: 'TASK',
    plain: true,
    spaceId: selectedSpaceId,
  });

  const q = fold(query.trim());
  const tasks = useMemo(() => {
    return rawTasks.filter((t) => {
      if (priorityFilter && (t.priority ?? 'MEDIUM') !== priorityFilter) return false;
      if (q && !fold(t.title).includes(q) && !fold(stepsText(t.steps)).includes(q)) return false;
      if (lens === 'late') return t.status !== 'DONE' && t.status !== 'CANCELLED' && dueGroup(t.dueDate) === 'late';
      if (lens === 'today') return t.status !== 'DONE' && t.status !== 'CANCELLED' && dueGroup(t.dueDate) === 'today';
      if (lens === 'high') return t.status !== 'DONE' && t.status !== 'CANCELLED' && (t.priority === 'URGENT' || t.priority === 'HIGH');
      return true;
    });
  }, [rawTasks, q, priorityFilter, lens]);

  const moveMutation = useMoveKanbanCard();
  const trashWithUndo = useTrashWithUndo();
  const copyWithUndo = useCopyWithUndo();
  const history = useUndo();

  const handleMove = async (p: { taskId: string; column: TaskColumn; beforeId?: string; afterId?: string; from: BoardPlace }) => {
    const to: BoardPlace = { status: p.column.group, columnId: p.column.id, beforeId: p.beforeId, afterId: p.afterId };
    const res = await moveMutation.mutateAsync({ objectId: p.taskId, ...to });
    const name = shortTitle(rawTasks.find((t) => t.id === p.taskId)?.title ?? res.title);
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
      {standalone && (
        <div className={styles.headerToolbar}>
          <div className={styles.actions}>
            <Button
              variant={showCancelled ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setLocalCancelled(!showCancelled)}
              title="Bật/tắt hiển thị cột việc đã huỷ"
            >
              {showCancelled ? 'Ẩn cột Đã huỷ' : 'Hiện cột Đã huỷ'}
            </Button>
          </div>
        </div>
      )}

      <div className={styles.boardContainer}>
        {isLoading || columnsLoading ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
            <Skeleton height="350px" />
            <Skeleton height="350px" />
            <Skeleton height="350px" />
          </div>
        ) : (
          <KanbanBoard
            tasks={tasks}
            columns={columns}
            onMove={handleMove}
            onTaskDeleted={(task) => void trashWithUndo(task)}
            onCopyTask={
              canAdd && space
                ? (task) => void copyWithUndo({ id: task.id, title: task.title }, { id: space.id, name: space.name }, (id) => openDrawer(id))
                : undefined
            }
            spaceId={canAdd ? selectedSpaceId : undefined}
            onSelectTask={(task) => openDrawer(task.id)}
            showCancelled={showCancelled}
          />
        )}
      </div>

      {!onOpen && selectedDrawerId && (
        <ObjectDetailDrawer
          objectId={selectedDrawerId}
          onClose={() => setSelectedDrawerId(null)}
          onSelectObject={(id) => setSelectedDrawerId(id)}
        />
      )}
    </div>
  );
}
