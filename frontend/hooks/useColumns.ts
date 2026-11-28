'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createColumn, deleteColumn, listColumns, renameColumn, reorderColumns, type TaskColumn } from '@/lib/columns-api';
import type { TaskStatus } from '@/lib/objects-api';
import { OBJECTS_QUERY_KEY } from './useObjects';

export const columnsKey = (spaceId?: string | null) => ['columns', spaceId ?? ''];

/** Cột trạng thái của một Không gian (QD-49). Không có Không gian thì không tải. */
export function useColumns(spaceId?: string | null) {
  return useQuery({
    queryKey: columnsKey(spaceId),
    queryFn: () => listColumns(spaceId as string),
    enabled: !!spaceId,
    staleTime: 60_000,
  });
}

/** Thêm, đổi tên, xếp lại, xoá cột; máy chủ trả lại toàn bộ cột nên đặt thẳng vào bộ nhớ đệm. */
export function useColumnMutations(spaceId: string) {
  const qc = useQueryClient();
  const set = (cols: TaskColumn[]) => qc.setQueryData(columnsKey(spaceId), cols);
  return {
    create: useMutation({ mutationFn: (b: { name: string; group: TaskStatus }) => createColumn(spaceId, b), onSuccess: set }),
    rename: useMutation({ mutationFn: (v: { id: string; name: string }) => renameColumn(spaceId, v.id, v.name), onSuccess: set }),
    reorder: useMutation({ mutationFn: (ids: string[]) => reorderColumns(spaceId, ids), onSuccess: set }),
    remove: useMutation({
      mutationFn: (id: string) => deleteColumn(spaceId, id),
      onSuccess: (cols) => {
        set(cols);
        // Việc của cột bị xoá về cột đầu của nhóm
        void qc.invalidateQueries({ queryKey: OBJECTS_QUERY_KEY });
      },
    }),
  };
}
