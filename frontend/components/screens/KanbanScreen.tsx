'use client';

import React, { useMemo, useState } from 'react';
import { useCopyWithUndo, useObjects, useTrashWithUndo } from '@/hooks/useObjects';
import { shortTitle, useUndo } from '@/components/undo/UndoProvider';
import { moveKanbanCard } from '@/lib/views-api';
import { useMoveKanbanCard } from '@/hooks/useViews';
import { useScope } from '@/lib/scope-context';
import { useColumns } from '@/hooks/useColumns';
import { columnOf, GROUP_ORDER, type TaskColumn } from '@/lib/columns-api';
import { type AppObject, updateObjectLifecycle } from '@/lib/objects-api';
import { dueGroup } from '@/lib/datetime';
import { fold } from '@/lib/text';
import { hasStepMatch } from '@/lib/steps';
import type { QuickTaskLens } from '@/components/tasks/TaskList';
import KanbanBoard, { type BoardPlace } from '@/components/views/KanbanBoard';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import { Skeleton } from '@/components/ui/Skeleton';
import styles from './Kanban.module.css';

const place = (objectId: string, p: BoardPlace) =>
  moveKanbanCard({ objectId, ...p })
    .catch(() => moveKanbanCard({ objectId, status: p.status, ...(p.columnId && { columnId: p.columnId }) }))
    .catch(() => moveKanbanCard({ objectId, status: p.status }));

/**
 * Sắp xếp danh sách ID thẻ khớp tìm kiếm theo đúng thứ tự cột Trái → Phải và thẻ Trên → Dưới trên Bảng,
 * trong đó ưu tiên toàn bộ thẻ khớp Tên việc lên trước rồi mới tới các thẻ chỉ khớp Bước con.
 */
export function orderBoardSearchMatches(tasks: AppObject[], columns: TaskColumn[], rawQuery: string): string[] {
  const q = fold(rawQuery.trim());
  if (!q) return [];
  const matchesTitle = (t: AppObject) => fold(t.title).includes(q);
  const matchesStepsOnly = (t: AppObject) => !matchesTitle(t) && hasStepMatch(t.steps, q);

  if (columns.length === 0) {
    return [...tasks.filter(matchesTitle), ...tasks.filter(matchesStepsOnly)].map((t) => t.id);
  }

  const rank = (t: AppObject) => (t.boardRank === null || t.boardRank === undefined ? Number.POSITIVE_INFINITY : t.boardRank);
  const doneAt = (t: AppObject) => new Date(t.completedAt ?? t.updatedAt).getTime() || 0;
  const visibleCols = GROUP_ORDER.filter((g) => g !== 'CANCELLED').flatMap((g) => columns.filter((c) => c.group === g));

  const titleIds: string[] = [];
  const stepOnlyIds: string[] = [];
  for (const col of visibleCols) {
    const colTasks = tasks.filter((t) => columnOf(t, columns)?.id === col.id && (matchesTitle(t) || hasStepMatch(t.steps, q)));
    if (col.group === 'DONE') {
      colTasks.sort((a, b) => doneAt(b) - doneAt(a));
    } else {
      colTasks.sort((a, b) => (rank(a) === rank(b) ? 0 : rank(a) < rank(b) ? -1 : 1));
    }
    for (const t of colTasks) {
      if (matchesTitle(t)) titleIds.push(t.id);
      else stepOnlyIds.push(t.id);
    }
  }
  return [...titleIds, ...stepOnlyIds];
}

interface Props {
  onOpen?: (id: string) => void;
  query?: string;
  priorityFilter?: string;
  lens?: QuickTaskLens;
  focusedTaskId?: string | null;
  focusSignal?: number;
}

export default function KanbanScreen({ onOpen, query = '', priorityFilter = '', lens = 'all', focusedTaskId, focusSignal }: Props = {}) {
  const { spaceId: selectedSpaceId, space } = useScope();
  const canAdd = !!selectedSpaceId && !!space;

  const [selectedDrawerId, setSelectedDrawerId] = useState<string | null>(null);
  const openDrawer = onOpen ?? setSelectedDrawerId;

  const { data: columns = [], isLoading: columnsLoading } = useColumns(selectedSpaceId);
  const { data: rawTasks = [], isLoading } = useObjects({
    type: 'TASK',
    plain: true,
    spaceId: selectedSpaceId,
  });

  // Giữ nguyên mọi thẻ thuộc bộ lọc ưu tiên/nhóm trên Bảng (không xoá thẻ khi gõ tìm kiếm để giữ ngữ cảnh không gian)
  const tasks = useMemo(() => {
    return rawTasks.filter((t) => {
      if (t.status === 'CANCELLED') return false;
      if (priorityFilter && (t.priority ?? 'MEDIUM') !== priorityFilter) return false;
      if (lens === 'late') return t.status !== 'DONE' && dueGroup(t.dueDate) === 'late';
      if (lens === 'today') return t.status !== 'DONE' && dueGroup(t.dueDate) === 'today';
      if (lens === 'high') return t.status !== 'DONE' && (t.priority === 'URGENT' || t.priority === 'HIGH');
      if (lens === 'done') return t.status === 'DONE';
      return true;
    });
  }, [rawTasks, priorityFilter, lens]);

  const matchedIds = useMemo(() => {
    const ids = orderBoardSearchMatches(tasks, columns, query);
    return query.trim() ? new Set(ids) : undefined;
  }, [tasks, columns, query]);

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
      <div className={styles.boardContainer}>
        {isLoading || columnsLoading ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', padding: '24px' }}>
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
            searchQuery={query}
            matchedIds={matchedIds}
            focusedTaskId={focusedTaskId}
            focusSignal={focusSignal}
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
