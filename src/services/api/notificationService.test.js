import { apiRequest } from './apiClient';
import {
  getUnreadNotificationCount,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from './notificationService';

jest.mock('./apiClient', () => ({
  apiRequest: jest.fn(),
}));

describe('notification API', () => {
  beforeEach(() => apiRequest.mockReset());

  test('lists the newest page and sends the unread filter privately', async () => {
    const page = { items: [], next_cursor: null, unread_count: 0 };
    apiRequest.mockResolvedValue(page);

    await expect(listNotifications()).resolves.toEqual(page);

    expect(apiRequest).toHaveBeenCalledWith(
      '/notifications?limit=20&unread=false',
      { private: true },
    );
    await listNotifications({ cursor: 'next cursor', limit: 30, unread: true });
    expect(apiRequest).toHaveBeenLastCalledWith(
      '/notifications?limit=30&unread=true&cursor=next%20cursor',
      { private: true },
    );
  });

  test('caps a requested page at the API maximum', async () => {
    await listNotifications({ limit: 1000 });

    expect(apiRequest).toHaveBeenCalledWith(
      '/notifications?limit=100&unread=false',
      { private: true },
    );
  });

  test('gets the lightweight badge count privately', async () => {
    apiRequest.mockResolvedValue({ unread_count: 3 });

    await expect(getUnreadNotificationCount()).resolves.toEqual({
      unread_count: 3,
    });

    expect(apiRequest).toHaveBeenCalledWith('/notifications/unread-count', {
      private: true,
    });
  });

  test('marks one notification read by ID', async () => {
    await markNotificationRead('notification/id');

    expect(apiRequest).toHaveBeenCalledWith(
      '/notifications/notification%2Fid/read',
      { method: 'POST', private: true },
    );
  });

  test('marks all notifications read without a request body', async () => {
    await markAllNotificationsRead();

    expect(apiRequest).toHaveBeenCalledWith('/notifications/read-all', {
      method: 'POST',
      private: true,
    });
  });
});
