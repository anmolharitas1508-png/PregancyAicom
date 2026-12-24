import React from 'react';
import ReactTestRenderer, {act} from 'react-test-renderer';
import {NotificationProvider, useNotifications} from './NotificationProvider';
import {
  getUnreadNotificationCount,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/api/notificationService';

jest.mock('../state/AuthContext', () => ({
  useAuth: () => ({user: {uid: 'user-1'}}),
}));
jest.mock('../state/HealthDataContext', () => ({
  useHealthData: () => ({
    healthData: {notificationPreferences: {}},
    hydrated: true,
    updateHealthData: jest.fn(),
  }),
}));
jest.mock('../services/deviceTokenService', () => ({
  registerFcmDeviceToken: jest.fn(() => Promise.resolve()),
}));
jest.mock('../services/api/notificationService', () => ({
  getUnreadNotificationCount: jest.fn(),
  listNotifications: jest.fn(),
  markAllNotificationsRead: jest.fn(),
  markNotificationRead: jest.fn(),
}));
jest.mock('./notificationHistory', () => ({
  loadHistory: jest.fn(() => Promise.resolve([])),
  markAllRead: jest.fn(() => Promise.resolve([])),
  markRead: jest.fn(() => Promise.resolve([])),
}));
jest.mock('./notificationNavigation', () => ({
  handleNotificationEvent: jest.fn(),
  onNotificationActivity: jest.fn(() => jest.fn()),
  openFromNotification: jest.fn(() => Promise.resolve()),
  openPendingNotification: jest.fn(),
}));
jest.mock('./notificationScheduler', () => ({
  cancelAllNotifications: jest.fn(() => Promise.resolve()),
  getPermissionStatus: jest.fn(() => Promise.resolve('granted')),
  requestPermission: jest.fn(() => Promise.resolve('granted')),
  syncNotifications: jest.fn(() => Promise.resolve()),
}));

const emptyPage = {items: [], next_cursor: null, unread_count: 0};

const renderProvider = async () => {
  let context;
  const Probe = () => {
    context = useNotifications();
    return null;
  };
  let tree;
  await act(async () => {
    tree = ReactTestRenderer.create(
      <NotificationProvider>
        <Probe />
      </NotificationProvider>,
    );
    await new Promise(resolve => setTimeout(resolve, 0));
  });
  return {context: () => context, tree};
};

describe('NotificationProvider server notifications', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    getUnreadNotificationCount.mockResolvedValue({unread_count: 4});
    listNotifications.mockResolvedValue(emptyPage);
    markNotificationRead.mockResolvedValue({read: true});
    markAllNotificationsRead.mockResolvedValue({unread_count: 0});
  });

  test('refreshes only the lightweight badge count during app sync', async () => {
    const {context, tree} = await renderProvider();

    expect(getUnreadNotificationCount).toHaveBeenCalled();
    expect(context().unreadCount).toBe(4);
    expect(listNotifications).not.toHaveBeenCalled();

    act(() => tree.unmount());
  });

  test('maps server items and appends the next cursor page', async () => {
    const firstPage = {
      items: [
        {
          id: 'notice-1',
          kind: 'weekly_update',
          title: 'Week update',
          body: 'A new week.',
          route: 'PregnancyWeek',
          created_at: '2026-12-22T10:00:00Z',
          read: false,
        },
      ],
      next_cursor: 'cursor-2',
      unread_count: 2,
    };
    const secondPage = {
      items: [
        {
          id: 'notice-2',
          kind: 'milestone',
          title: 'Milestone',
          body: 'A milestone.',
          route: null,
          created_at: '2026-12-21T10:00:00Z',
          read: true,
        },
      ],
      next_cursor: null,
      unread_count: 2,
    };
    listNotifications
      .mockResolvedValueOnce(firstPage)
      .mockResolvedValueOnce(secondPage);
    const {context, tree} = await renderProvider();

    await act(async () => context().refreshHistory());
    expect(context().history[0]).toMatchObject({
      notification_id: 'notice-1',
      notification_type: 'weekly_update',
      deep_link: 'pregnancyai://PregnancyWeek',
      read_status: 'unread',
    });

    await act(async () => context().loadMoreHistory());
    expect(context().history).toHaveLength(2);
    expect(context().history[1]).toMatchObject({
      notification_id: 'notice-2',
      deep_link: null,
      read_status: 'read',
    });

    act(() => tree.unmount());
  });

  test('marks server items read and refreshes the badge', async () => {
    listNotifications.mockResolvedValue({
      ...emptyPage,
      items: [
        {
          id: 'notice-1',
          kind: 'weekly_update',
          title: 'Week update',
          body: 'A new week.',
          route: null,
          created_at: '2026-12-22T10:00:00Z',
          read: false,
        },
      ],
      unread_count: 1,
    });
    const {context, tree} = await renderProvider();
    await act(async () => context().refreshHistory());
    getUnreadNotificationCount.mockResolvedValue({unread_count: 0});

    await act(async () => context().markRead(['notice-1']));

    expect(markNotificationRead).toHaveBeenCalledWith('notice-1');
    expect(context().unreadCount).toBe(0);

    act(() => tree.unmount());
  });
});
