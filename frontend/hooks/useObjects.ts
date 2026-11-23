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
  copyObject,
  removeObjectFromSpace,
  emptyTrash,
  QueryObjectsParams,
  type AppObject,
  CreateObjectPayload,
  UpdateObjectPayload,
  ObjectType,
  TaskStatus,
} from '@/lib/objects-api';
import { createRelation } from '@/lib/relations-api';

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
      // Danh sách Ghi chú đọc theo khoá riêng: thêm xong phải hiện ngay
      queryClient.invalidateQueries({ queryKey: ['library'] });
      queryClient.invalidateQueries({ queryKey: ['spaces'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['planning'] });
      queryClient.invalidateQueries({ queryKey: ['knowledge'] });
      queryClient.invalidateQueries({ queryKey: ['study'] });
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
      // Danh sách Ghi chú (tên, đoạn trích, nguồn QD-61)
      queryClient.invalidateQueries({ queryKey: ['library'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['planning'] });
      queryClient.invalidateQueries({ queryKey: ['knowledge'] });
      queryClient.invalidateQueries({ queryKey: ['study'] });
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
      queryClient.invalidateQueries({ queryKey: ['study'] });
      queryClient.invalidateQueries({ queryKey: ['kanban'] });
      queryClient.invalidateQueries({ queryKey: ['calendar'] });
      queryClient.invalidateQueries({ queryKey: ['spaces'] });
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
    async (task: { id: string; title: string; status: TaskStatus | null; columnId?: string | null }, next: TaskStatus) => {
      const prev: TaskStatus = task.status ?? 'TODO';
      // Hoàn tác đưa về đúng cột tự đặt cũ (QD-49), không chỉ về nhóm
      const prevColumn = task.columnId ?? null;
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
          await updateObject(task.id, { status: prev, ...(prevColumn && { columnId: prevColumn }) }).catch(() => updateObject(task.id, { status: prev }));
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
      queryClient.invalidateQueries({ queryKey: ['study'] });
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
      queryClient.invalidateQueries({ queryKey: ['study'] });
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
      queryClient.invalidateQueries({ queryKey: ['study'] });
    },
  });
}

/**
 * Chuyển một mục sang Không gian khác (QD-46): không hỏi lại, hiện «Đã chuyển … · Hoàn tác» và ghi vào ↶ ↷.
 * Việc đang thuộc Mốc thì rời mốc (hoàn tác thì gắn lại); chuyển Mốc thì các việc trong mốc đi theo (hoàn tác thì về cùng).
 */
export function useMoveToSpaceWithUndo() {
  const { mutateAsync } = useAttachObjectToSpace();
  const toast = useToast();
  const history = useUndo();
  const queryClient = useQueryClient();
  return useCallback(
    async (item: { id: string; title: string; fromSpaceId: string }, to: { id: string; name: string }): Promise<boolean> => {
      let res;
      try {
        res = await mutateAsync({ objectId: item.id, spaceId: to.id });
      } catch (e) {
        toast.error(e instanceof Error ? e.message : 'Không chuyển được');
        return false;
      }
      const milestoneId = res.leftMilestoneId ?? null;
      const back = async () => {
        await attachObjectToSpace(item.id, item.fromSpaceId);
        if (milestoneId) await createRelation({ fromObjectId: milestoneId, toObjectId: item.id, relationType: 'PARENT_OF' }).catch(() => undefined);
      };
      const name = shortTitle(item.title);
      const entryId = history?.push({
        label: `Chuyển «${name}» sang «${to.name}»`,
        undo: back,
        redo: () => attachObjectToSpace(item.id, to.id),
      });
      const backDirect = () =>
        back()
          .then(() => {
            for (const key of [OBJECTS_QUERY_KEY, ['spaces'], ['relations'], ['dashboard'], ['planning'], ['kanban']]) void queryClient.invalidateQueries({ queryKey: key });
            toast.info(`Đã đưa «${name}» về chỗ cũ`);
          })
          .catch(() => toast.error('Không hoàn tác được'));
      const extra = res.movedCount && res.movedCount > 1 ? ` cùng ${res.movedCount - 1} việc trong mốc` : milestoneId ? ' (đã rời mốc cũ)' : '';
      toast.success(`Đã chuyển «${name}» sang «${to.name}»${extra}`, {
        undoText: 'Hoàn tác',
        onUndo: () => void (history && entryId !== undefined ? history.undoEntry(entryId) : backDirect()),
        duration: 8000,
      });
      void queryClient.invalidateQueries({ queryKey: ['relations'] });
      void queryClient.invalidateQueries({ queryKey: ['kanban'] });
      return true;
    },
    [mutateAsync, toast, history, queryClient],
  );
}

/**
 * Tạo bản sao (QD-47): «Đã tạo bản sao …» kèm «Mở» và «Hoàn tác» (đưa bản sao vào Thùng rác), ghi vào ↶ ↷.
 * Trả về bản sao, hoặc null khi lỗi.
 */
export function useCopyWithUndo() {
  const toast = useToast();
  const history = useUndo();
  const queryClient = useQueryClient();
  return useCallback(
    async (item: { id: string; title: string }, to: { id: string; name: string }, onOpen?: (id: string) => void): Promise<AppObject | null> => {
      let created: AppObject;
      try {
        created = await copyObject(item.id, to.id);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : 'Không tạo được bản sao');
        return null;
      }
      for (const key of [OBJECTS_QUERY_KEY, ['library'], ['spaces'], ['relations'], ['dashboard'], ['planning'], ['kanban'], ['calendar']]) {
        void queryClient.invalidateQueries({ queryKey: key });
      }
      const entry = createdEntry(created);
      const entryId = history?.push({ ...entry, label: `Tạo bản sao «${shortTitle(created.title)}»` });
      toast.success(`Đã tạo bản sao «${shortTitle(created.title)}» ở «${to.name}»`, {
        undoText: 'Hoàn tác',
        onUndo: () =>
          void (history && entryId !== undefined
            ? history.undoEntry(entryId)
            : entry.undo().then(() => queryClient.invalidateQueries({ queryKey: OBJECTS_QUERY_KEY }))),
        ...(onOpen && { secondary: { label: 'Mở', onClick: () => onOpen(created.id) } }),
        duration: 8000,
      });
      return created;
    },
    [toast, history, queryClient],
  );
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
      queryClient.invalidateQueries({ queryKey: ['study'] });
    },
  });
}
