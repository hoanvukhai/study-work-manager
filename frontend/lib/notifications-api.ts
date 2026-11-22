import { apiRequest } from './api';

export type NotificationType =
  | 'DEADLINE_SOON'
  | 'OVERDUE'
  | 'EVENT_SOON'
  | 'DAILY_DIGEST'
  | 'STUDY_DUE'
  | 'UNBLOCKED'
  | 'REFLECT_EVENT'
  | 'REFLECT_WEEKLY'
  | 'SYSTEM'
  | string;

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  objectId: string | null;
  /** Hành động đi kèm: { action: 'open', href }. */
  data?: { action?: 'open'; objectId?: string; href?: string } | null;
  isRead: boolean;
  createdAt: string;
  /** Không gian của mục liên quan (nếu có). */
  space?: { id: string; name: string; icon: string } | null;
}

export interface NotificationList {
  items: AppNotification[];
  unreadCount: number;
}

export interface NotificationSettings {
  remindBeforeMinutes: number;
  quietHoursEnabled: boolean;
  quietStartMinute: number;
  quietEndMinute: number;
  enableDeadline: boolean;
  enableOverdue: boolean;
  enableEvent: boolean;
  enableDigest: boolean;
  enableStudy: boolean;
  /** Cờ cũ (thông báo «việc được mở khoá» đã bỏ, QD-48). */
  enableUnblocked?: boolean;
  emailDigest: boolean;
  emailWeekly: boolean;
}

export const getNotifications = (unreadOnly = false, limit = 50) =>
  apiRequest<NotificationList>(`/notifications?limit=${limit}${unreadOnly ? '&unreadOnly=true' : ''}`);
export const getUnreadCount = () => apiRequest<{ unreadCount: number }>('/notifications/unread-count');
export const markNotificationRead = (id: string) =>
  apiRequest<{ message: string }>(`/notifications/${id}/read`, { method: 'PATCH' });
export const markAllNotificationsRead = () =>
  apiRequest<{ updated: number }>('/notifications/read-all', { method: 'PATCH' });
export const deleteNotification = (id: string) =>
  apiRequest<{ message: string }>(`/notifications/${id}`, { method: 'DELETE' });
export const getNotificationSettings = () => apiRequest<NotificationSettings>('/notifications/settings');
export const updateNotificationSettings = (patch: Partial<NotificationSettings>) =>
  apiRequest<NotificationSettings>('/notifications/settings', { method: 'PATCH', body: JSON.stringify(patch) });
