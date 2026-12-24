import { apiRequest } from './apiClient';

export const NOTIFICATION_PAGE_SIZE = 20;
export const NOTIFICATION_MAX_PAGE_SIZE = 100;

export const listNotifications = ({
  cursor,
  limit = NOTIFICATION_PAGE_SIZE,
  unread = false,
} = {}) => {
  const params = [
    [
      'limit',
      Math.min(Math.max(Math.trunc(limit) || 1, 1), NOTIFICATION_MAX_PAGE_SIZE),
    ],
    ['unread', unread],
    ['cursor', cursor],
  ]
    .filter(
      ([, value]) => value !== undefined && value !== null && value !== '',
    )
    .map(
      ([key, value]) =>
        `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`,
    )
    .join('&');
  return apiRequest(`/notifications?${params}`, { private: true });
};

export const getUnreadNotificationCount = () =>
  apiRequest('/notifications/unread-count', { private: true });

export const markNotificationRead = notificationId =>
  apiRequest(`/notifications/${encodeURIComponent(notificationId)}/read`, {
    method: 'POST',
    private: true,
  });

export const markAllNotificationsRead = () =>
  apiRequest('/notifications/read-all', { method: 'POST', private: true });

// DELETE /notifications/{id} → {unread_count}. Removes it for good.
export const deleteNotification = notificationId =>
  apiRequest(`/notifications/${encodeURIComponent(notificationId)}`, {
    method: 'DELETE',
    private: true,
  });
