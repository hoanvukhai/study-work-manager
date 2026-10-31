import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  acceptInvite, addComment, deleteComment, editComment, getActivity, getComments, getMembers, getMyInvites, getPendingInvites,
  inviteMember, removeMember, revokeInvite, setMemberRole, type InviteRole,
} from '@/lib/collab-api';

const MEMBERS = 'collab-members';
const INVITES = 'collab-invites';
const COMMENTS = 'collab-comments';

export const useMembers = (spaceId: string) => useQuery({ queryKey: [MEMBERS, spaceId], queryFn: () => getMembers(spaceId), enabled: Boolean(spaceId) });
export const usePendingInvites = (spaceId: string, enabled: boolean) => useQuery({ queryKey: [INVITES, spaceId], queryFn: () => getPendingInvites(spaceId), enabled });
export const useMyInvites = () => useQuery({ queryKey: [INVITES, 'mine'], queryFn: getMyInvites, staleTime: 60_000 });
export const useActivity = (spaceId: string) => useQuery({ queryKey: ['collab-activity', spaceId], queryFn: () => getActivity(spaceId), enabled: Boolean(spaceId) });
export const useComments = (objectId: string, enabled = true) =>
  useQuery({ queryKey: [COMMENTS, objectId], queryFn: () => getComments(objectId), enabled: enabled && Boolean(objectId), refetchInterval: 30_000 });

/** Mọi thay đổi nhóm làm mới danh sách Không gian, mục và thành viên. */
function useInvalidateCollab() {
  const qc = useQueryClient();
  return () => {
    for (const key of [MEMBERS, INVITES, 'spaces', 'objects', 'collab-activity', 'notifications']) qc.invalidateQueries({ queryKey: [key] });
  };
}

export function useInviteMember(spaceId: string) {
  const done = useInvalidateCollab();
  return useMutation({ mutationFn: (p: { email: string; role: InviteRole }) => inviteMember(spaceId, p.email, p.role), onSuccess: done });
}
export function useSetMemberRole(spaceId: string) {
  const done = useInvalidateCollab();
  return useMutation({ mutationFn: (p: { userId: string; role: InviteRole }) => setMemberRole(spaceId, p.userId, p.role), onSuccess: done });
}
export function useRemoveMember(spaceId: string) {
  const done = useInvalidateCollab();
  return useMutation({ mutationFn: (userId: string) => removeMember(spaceId, userId), onSuccess: done });
}
export function useRevokeInvite(spaceId: string) {
  const done = useInvalidateCollab();
  return useMutation({ mutationFn: (inviteId: string) => revokeInvite(spaceId, inviteId), onSuccess: done });
}
export function useAcceptInvite() {
  const done = useInvalidateCollab();
  return useMutation({ mutationFn: acceptInvite, onSuccess: done });
}
export function useAddComment(objectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (content: string) => addComment(objectId, content),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [COMMENTS, objectId] });
      qc.invalidateQueries({ queryKey: ['collab-activity'] });
    },
  });
}
export function useEditComment(objectId: string) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (p: { id: string; content: string }) => editComment(p.id, p.content), onSuccess: () => qc.invalidateQueries({ queryKey: [COMMENTS, objectId] }) });
}
export function useDeleteComment(objectId: string) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id: string) => deleteComment(id), onSuccess: () => qc.invalidateQueries({ queryKey: [COMMENTS, objectId] }) });
}
