'use client';

import { useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/components/ui/Toast';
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

export function useCreateObject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateObjectPayload) => createObject(payload),
    onSuccess: () => {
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

/**
 * Xoá một mục: vào Thùng rác ngay, không hỏi lại, rồi hiện «Đã xoá … · Hoàn tác» 8 giây
 * (plan/12 «Xoá, hoàn tác và chia sẻ»). Trả về true khi đã xoá được.
 */
export function useTrashWithUndo() {
  const { mutateAsync, mutate } = useUpdateObjectLifecycle();
  const toast = useToast();
  return useCallback(
    async (item: { id: string; title: string }): Promise<boolean> => {
      try {
        await mutateAsync({ id: item.id, action: 'TRASH' });
      } catch (e) {
        toast.error(e instanceof Error ? e.message : 'Không xoá được');
        return false;
      }
      const name = item.title.length > 40 ? `${item.title.slice(0, 40)}…` : item.title;
      toast.success(`Đã xoá «${name}»`, {
        undoText: 'Hoàn tác',
        onUndo: () =>
          mutate(
            { id: item.id, action: 'RESTORE' },
            {
              onSuccess: () => toast.info(`Đã khôi phục «${name}»`),
              onError: () => toast.error('Không hoàn tác được. Khôi phục ở Thùng rác.'),
            },
          ),
        duration: 8000,
      });
      return true;
    },
    [mutateAsync, mutate, toast],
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
