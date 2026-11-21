'use client';

import { useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/components/ui/Toast';
import { shortTitle, useUndo, type UndoEntry } from '@/components/undo/UndoProvider';
import {
  getObjects,
  getObject,
  createObject,
  updateObject,
  updateObjectLifecycle,
  deleteObject,
  attachObjectToSpace,
  removeObjectFromSpace,
  convertObjectType,
  emptyTrash,
  QueryObjectsParams,
  CreateObjectPayload,
  UpdateObjectPayload,
  ObjectType,
  TaskStatus,
} from '@/lib/objects-api';

export const OBJECTS_QUERY_KEY = ['objects'];

export function useObjects(params?: QueryObjectsParams, opts?: { refetchInterval?: number | false; enabled?: boolean }) {
  return useQuery({
    queryKey: [...OBJECTS_QUERY_KEY, params],
    queryFn: () => getObjects(params),
    refetchInterval: opts?.refetchInterval ?? false,
    enabled: opts?.enabled ?? true,
  });
}

export function useObject(id: string) {
  return useQuery({
    queryKey: [...OBJECTS_QUERY_KEY, id],
    queryFn: () => getObject(id),
    enabled: Boolean(id),
  });
}

/** `undoable`: ghi thao tác «Thêm …» vào ↶ ↷ của Không gian (các ô thêm theo khu, plan/12). */
export function useCreateObject(opts?: { undoable?: boolean }) {
  const queryClient = useQueryClient();
  const history = useUndo();
  const undoable = !!opts?.undoable;
  return useMutation({
    mutationFn: (payload: CreateObjectPayload) => createObject(payload),
    onSuccess: (created) => {
      if (undoable) history?.push(createdEntry(created));
      queryClient.invalidateQueries({ queryKey: OBJECTS_QUERY_KEY });
      // Thư viện và danh sách Ghi chú đọc theo khoá riêng: thêm xong phải hiện ngay
      queryClient.invalidateQueries({ queryKey: ['library'] });
      queryClient.invalidateQueries({ queryKey: ['spaces'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['planning'] });
      queryClient.invalidateQueries({ queryKey: ['knowledge'] });
      queryClient.invalidateQueries({ queryKey: ['kanban'] });
      queryClient.invalidateQueries({ queryKey: ['calendar'] });
    },
  });
}

export function useUpdateObject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateObjectPayload }) =>
      updateObject(id, payload),
    onSuccess: (_data, { id }) => {
      queryClient.invalidateQueries({ queryKey: OBJECTS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: [...OBJECTS_QUERY_KEY, id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['planning'] });
      queryClient.invalidateQueries({ queryKey: ['knowledge'] });
      queryClient.invalidateQueries({ queryKey: ['kanban'] });
      queryClient.invalidateQueries({ queryKey: ['calendar'] });
    },
  });
}

export function useUpdateObjectLifecycle() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      action,
    }: {
      id: string;
      action: 'TRASH' | 'RESTORE';
    }) => updateObjectLifecycle(id, action),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: OBJECTS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: [...OBJECTS_QUERY_KEY, id] });
      queryClient.invalidateQueries({ queryKey: ['library'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['planning'] });
      queryClient.invalidateQueries({ queryKey: ['knowledge'] });
      queryClient.invalidateQueries({ queryKey: ['kanban'] });
      queryClient.invalidateQueries({ queryKey: ['calendar'] });
      queryClient.invalidateQueries({ queryKey: ['spaces'] });
    },
  });
}

export function useConvertObjectType() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, targetType }: { id: string; targetType: ObjectType }) =>
      convertObjectType(id, targetType),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: OBJECTS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: [...OBJECTS_QUERY_KEY, id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['planning'] });
      queryClient.invalidateQueries({ queryKey: ['knowledge'] });
      queryClient.invalidateQueries({ queryKey: ['kanban'] });
      queryClient.invalidateQueries({ queryKey: ['calendar'] });
    },
  });
}

/** Thao tác «thêm» để hoàn tác: hoàn tác là đưa mục vào Thùng rác, làm lại là khôi phục (giữ nguyên mã mục). */
export function createdEntry(o: { id: string; title: string }): UndoEntry {
  return {
    label: `Thêm «${shortTitle(o.title)}»`,
    undo: () => updateObjectLifecycle(o.id, 'TRASH'),
    redo: () => updateObjectLifecycle(o.id, 'RESTORE'),
  };
}

/**
 * Xoá một mục: vào Thùng rác ngay, không hỏi lại, rồi hiện «Đã xoá … · Hoàn tác» 8 giây
 * (plan/12 «Xoá, hoàn tác và chia sẻ»). Thao tác được ghi vào ↶ ↷ của Không gian. Trả về true khi đã xoá được.
 */
export function useTrashWithUndo() {
  const { mutateAsync } = useUpdateObjectLifecycle();
  const toast = useToast();
  const history = useUndo();
  const queryClient = useQueryClient();
  return useCallback(
    async (item: { id: string; title: string }): Promise<boolean> => {
      try {
        await mutateAsync({ id: item.id, action: 'TRASH' });
      } catch (e) {
        toast.error(e instanceof Error ? e.message : 'Không xoá được');
        return false;
      }
      const name = shortTitle(item.title);
      const entryId = history?.push({
        label: `Xoá «${name}»`,
        undo: () => updateObjectLifecycle(item.id, 'RESTORE'),
        redo: () => updateObjectLifecycle(item.id, 'TRASH'),
      });
      // Không có bộ hoàn tác (ngoài khung chính): khôi phục thẳng
      const restoreDirect = () =>
        updateObjectLifecycle(item.id, 'RESTORE')
          .then(() => {
            void queryClient.invalidateQueries({ queryKey: OBJECTS_QUERY_KEY });
            void queryClient.invalidateQueries({ queryKey: ['library'] });
            toast.info(`Đã khôi phục «${name}»`);
          })
          .catch(() => toast.error('Không hoàn tác được. Khôi phục ở Thùng rác.'));
      toast.success(`Đã xoá «${name}»`, {
        undoText: 'Hoàn tác',
        onUndo: () => void (history && entryId !== undefined ? history.undoEntry(entryId) : restoreDirect()),
        duration: 8000,
      });
      return true;
    },
    [mutateAsync, toast, history, queryClient],
  );
}

/**
 * Tick xong / mở lại một việc, ghi vào ↶ ↷. Hoàn tác trả về trạng thái cũ; việc lặp lại vừa sinh lần sau
 * (nextOccurrenceId) thì đưa lần đó vào Thùng rác.
 */
export function useSetStatusWithUndo() {
  const { mutateAsync } = useUpdateObject();
  const toast = useToast();
  const history = useUndo();
  return useCallback(
    async (task: { id: string; title: string; status: TaskStatus | null }, next: TaskStatus) => {
      const prev: TaskStatus = task.status ?? 'TODO';
      if (prev === next) return;
      let res;
      try {
        res = await mutateAsync({ id: task.id, payload: { status: next } });
      } catch (e) {
        toast.error(e instanceof Error ? e.message : 'Không đổi được trạng thái');
        return;
      }
      const spawned = res.nextOccurrenceId;
      const name = shortTitle(task.title);
      history?.push({
        label: next === 'DONE' ? `Xong «${name}»` : `Mở lại «${name}»`,
        undo: async () => {
          await updateObject(task.id, { status: prev });
          if (spawned) await updateObjectLifecycle(spawned, 'TRASH').catch(() => undefined);
        },
        redo: () => updateObject(task.id, { status: next }),
      });
    },
    [mutateAsync, toast, history],
  );
}

export function useDeleteObject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteObject(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: OBJECTS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ['library'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['planning'] });
      queryClient.invalidateQueries({ queryKey: ['knowledge'] });
      queryClient.invalidateQueries({ queryKey: ['kanban'] });
      queryClient.invalidateQueries({ queryKey: ['calendar'] });
      queryClient.invalidateQueries({ queryKey: ['spaces'] });
    },
  });
}

export function useEmptyTrash() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => emptyTrash(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: OBJECTS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ['spaces'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['planning'] });
      queryClient.invalidateQueries({ queryKey: ['knowledge'] });
    },
  });
}

export function useAttachObjectToSpace() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ objectId, spaceId }: { objectId: string; spaceId: string }) =>
      attachObjectToSpace(objectId, spaceId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: OBJECTS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ['spaces'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['planning'] });
      queryClient.invalidateQueries({ queryKey: ['knowledge'] });
    },
  });
}

export function useRemoveObjectFromSpace() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ objectId, spaceId }: { objectId: string; spaceId: string }) =>
      removeObjectFromSpace(objectId, spaceId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: OBJECTS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ['spaces'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['planning'] });
      queryClient.invalidateQueries({ queryKey: ['knowledge'] });
    },
  });
}
