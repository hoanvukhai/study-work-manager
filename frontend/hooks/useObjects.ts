'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useReflectionOptional } from '@/components/loop/ReflectionProvider';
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

export function useObjects(params?: QueryObjectsParams, opts?: { refetchInterval?: number | false }) {
  return useQuery({
    queryKey: [...OBJECTS_QUERY_KEY, params],
    queryFn: () => getObjects(params),
    refetchInterval: opts?.refetchInterval ?? false,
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
      queryClient.invalidateQueries({ queryKey: ['spaces'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['planning'] });
      queryClient.invalidateQueries({ queryKey: ['knowledge'] });
      queryClient.invalidateQueries({ queryKey: ['kanban'] });
      queryClient.invalidateQueries({ queryKey: ['calendar'] });
    },
  });
}

/**
 * `reflectionMode`: khi việc vừa xong và đáng đúc kết thì hiện hộp thoại (mặc định), toast nhỏ (Kanban) hoặc không hiện.
 */
export function useUpdateObject(options?: { reflectionMode?: 'dialog' | 'toast' | 'none' }) {
  const queryClient = useQueryClient();
  const reflection = useReflectionOptional();
  const mode = options?.reflectionMode ?? 'dialog';
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateObjectPayload }) =>
      updateObject(id, payload),
    onSuccess: (data, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['loop'] });
      if (data?.reflection?.prompt && mode !== 'none') {
        reflection?.offer({ id: data.id, title: data.title, type: data.type }, data.reflection, mode);
      }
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
      action: 'ARCHIVE' | 'TRASH' | 'RESTORE';
    }) => updateObjectLifecycle(id, action),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: OBJECTS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: [...OBJECTS_QUERY_KEY, id] });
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

export function useDeleteObject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteObject(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: OBJECTS_QUERY_KEY });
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
