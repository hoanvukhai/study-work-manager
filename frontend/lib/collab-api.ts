import { apiRequest } from './api';

export type SpaceRole = 'OWNER' | 'EDITOR' | 'VIEWER';
export type InviteRole = 'EDITOR' | 'VIEWER';

export const ROLE_LABEL: Record<SpaceRole, string> = {
  OWNER: 'Chủ',
  EDITOR: 'Biên tập viên',
  VIEWER: 'Chỉ xem',
};

export interface SpaceMemberItem {
  userId: string;
  fullName: string;
  /** Chỉ chủ Không gian thấy email */
  email: string | null;
  role: SpaceRole;
  joinedAt: string | null;
}
export interface MembersResponse {
  myRole: SpaceRole;
  members: SpaceMemberItem[];
}
export interface PendingInvite {
  id: string;
  email: string;
  role: InviteRole;
  expiresAt: string;
  createdAt: string;
}
export interface MyInvite {
  id: string;
  role: InviteRole;
  spaceName: string;
  spaceIcon: string;
  invitedBy: string;
  expiresAt: string;
}
export interface CommentItem {
  id: string;
  content: string;
  createdAt: string;
  editedAt: string | null;
  author: { id: string; fullName: string };
  mine: boolean;
}
export interface ActivityItem {
  id: string;
  action: string;
  data: Record<string, unknown>;
  createdAt: string;
  actor: { id: string; fullName: string };
  object: { id: string; title: string } | null;
}

export const getMembers = (spaceId: string) => apiRequest<MembersResponse>(`/spaces/${spaceId}/members`);
export const setMemberRole = (spaceId: string, userId: string, role: InviteRole) =>
  apiRequest<{ userId: string; role: InviteRole }>(`/spaces/${spaceId}/members/${userId}`, { method: 'PATCH', body: JSON.stringify({ role }) });
export const removeMember = (spaceId: string, userId: string) => apiRequest<{ removed: boolean }>(`/spaces/${spaceId}/members/${userId}`, { method: 'DELETE' });

export const inviteMember = (spaceId: string, email: string, role: InviteRole) =>
  apiRequest<{ email: string; role: InviteRole; url: string; expiresInDays: number }>(`/spaces/${spaceId}/invites`, { method: 'POST', body: JSON.stringify({ email, role }) });
export const getPendingInvites = (spaceId: string) => apiRequest<PendingInvite[]>(`/spaces/${spaceId}/invites`);
export const revokeInvite = (spaceId: string, inviteId: string) => apiRequest<{ revoked: boolean }>(`/spaces/${spaceId}/invites/${inviteId}`, { method: 'DELETE' });
export const getMyInvites = () => apiRequest<MyInvite[]>('/invites/mine');
export const acceptInvite = (body: { token?: string; inviteId?: string }) => apiRequest<{ spaceId: string; role: InviteRole }>('/invites/accept', { method: 'POST', body: JSON.stringify(body) });

export const getComments = (objectId: string) => apiRequest<CommentItem[]>(`/objects/${objectId}/comments`);
export const addComment = (objectId: string, content: string) => apiRequest<CommentItem>(`/objects/${objectId}/comments`, { method: 'POST', body: JSON.stringify({ content }) });
export const editComment = (id: string, content: string) => apiRequest<{ id: string }>(`/comments/${id}`, { method: 'PATCH', body: JSON.stringify({ content }) });
export const deleteComment = (id: string) => apiRequest<{ deleted: boolean }>(`/comments/${id}`, { method: 'DELETE' });

export const getActivity = (spaceId: string) => apiRequest<ActivityItem[]>(`/spaces/${spaceId}/activity?limit=50`);

/** Dòng mô tả một hoạt động bằng tiếng Việt. */
export function describeActivity(a: ActivityItem): string {
  const who = a.actor.fullName;
  const title = a.object?.title ?? (a.data.title as string | undefined) ?? 'một mục';
  switch (a.action) {
    case 'OBJECT_CREATED':
      return `${who} đã thêm «${title}»`;
    case 'STATUS_CHANGED':
      return `${who} chuyển «${title}» sang ${statusText(a.data.to as string)}`;
    case 'ASSIGNED':
      return a.data.assigneeId ? `${who} giao «${title}» cho một thành viên` : `${who} bỏ giao «${title}»`;
    case 'COMMENTED':
      return `${who} bình luận ở «${title}»`;
    case 'MEMBER_JOINED':
      return `${who} đã tham gia nhóm`;
    case 'MEMBER_LEFT':
      return `${who} đã rời nhóm`;
    case 'MEMBER_REMOVED':
      return `${who} đã mời một thành viên ra khỏi nhóm`;
    case 'ROLE_CHANGED':
      return `${who} đổi vai trò một thành viên`;
    default:
      return `${who}: ${a.action}`;
  }
}

function statusText(s: string | undefined): string {
  return s === 'DONE' ? 'Xong' : s === 'IN_PROGRESS' ? 'Đang làm' : s === 'CANCELLED' ? 'Đã huỷ' : s === 'TODO' ? 'Cần làm' : (s ?? '');
}
