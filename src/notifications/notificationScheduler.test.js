import notifee, {AuthorizationStatus} from '@notifee/react-native';
import {
  cancelAllNotifications,
  syncNotifications,
} from './notificationScheduler';
import {loadHistory, markRead} from './notificationHistory';
import {createDefaultNotificationPreferences} from './notificationPreferences';
import {notificationInputsKey} from './NotificationProvider';
import {
  handleNotificationEvent,
  navigationRef,
} from './notificationNavigation';
import {scheduleAppointmentReminders} from '../utils/reminders';

jest.mock('@react-native-async-storage/async-storage', () => {
  const store = new Map();
  return {
    __store: store,
    getItem: jest.fn(async key => (store.has(key) ? store.get(key) : null)),
    setItem: jest.fn(async (key, value) => {
      store.set(key, value);
    }),
    removeItem: jest.fn(async key => {
      store.delete(key);
    }),
  };
});

jest.mock('@react-navigation/native', () => ({
  createNavigationContainerRef: () => ({
    isReady: jest.fn(() => true),
    getRootState: jest.fn(() => ({
      routeNames: ['Home', 'PregnancyWeek', 'Appointment', 'Medicines'],
    })),
    navigate: jest.fn(),
  }),
}));

const AsyncStorage = require('@react-native-async-storage/async-storage');

const USER = 'user-1';
const healthData = {
  pregnancyDatingMethod: 'doctor',
  pregnancyDueDate: '2027-06-01',
  appointments: [
    {
      id: 'a1',
      doctorName: 'Dr. Rao',
      purpose: 'Checkup',
      date: '2026-12-20',
      time: '10:00 AM',
      reminderTiming: '1day',
      status: 'scheduled',
    },
  ],
  medicines: [
    {
      id: 'm1',
      name: 'Folic acid',
      dosage: '1 tablet',
      time: '08:00 AM',
      frequency: 'daily',
      startDate: '2026-12-01',
      endDate: '2027-03-01',
      active: true,
    },
  ],
  ultrasoundRecords: [],
  pregnancyJournalEntries: [],
  vaccinationRecords: [],
};
const now = new Date(2026, 11, 9, 12, 0);
const prefs = (change = {}) => {
  const base = createDefaultNotificationPreferences();
  return {
    ...base,
    ...change,
    categories: {...base.categories, ...(change.categories || {})},
  };
};

// Ids notifee would report as scheduled, kept in step with the mock calls.
let scheduled;
const createdIds = () =>
  notifee.createTriggerNotification.mock.calls.map(([n]) => n.id);

beforeEach(() => {
  jest.useFakeTimers().setSystemTime(now);
  AsyncStorage.__store.clear();
  scheduled = new Set();
  jest.clearAllMocks();
  notifee.getNotificationSettings.mockResolvedValue({
    authorizationStatus: AuthorizationStatus.AUTHORIZED,
  });
  notifee.requestPermission.mockResolvedValue({
    authorizationStatus: AuthorizationStatus.AUTHORIZED,
  });
  notifee.getTriggerNotificationIds.mockImplementation(async () => [
    ...scheduled,
  ]);
  notifee.getDisplayedNotifications.mockResolvedValue([]);
  notifee.createTriggerNotification.mockImplementation(async n => {
    scheduled.add(n.id);
    return n.id;
  });
  notifee.cancelTriggerNotification.mockImplementation(async id => {
    scheduled.delete(id);
  });
  notifee.cancelAllNotifications.mockImplementation(async () => {
    scheduled.clear();
  });
});

afterEach(() => {
  jest.useRealTimers();
});

const sync = (preferences = prefs(), data = healthData, at = now) =>
  syncNotifications({userId: USER, healthData: data, preferences, now: at});

describe('notification scheduler', () => {
  test('new user with permission: schedules updates and saved reminders', async () => {
    const result = await sync();
    expect(result.permission).toBe('granted');
    const ids = createdIds();
    expect(ids).toContain('smart-weekly_update-w17');
    expect(ids).toContain('appointment-a1-1day');
    expect(ids).toContain('medicine-m1-daily');
  });

  test('every notification carries the full payload', async () => {
    await sync();
    const [notification] = notifee.createTriggerNotification.mock.calls.find(
      ([n]) => n.id === 'smart-weekly_update-w17',
    );
    expect(notification.data).toEqual({
      notification_id: 'smart-weekly_update-w17',
      notification_type: 'weekly_update',
      title: '🎉 Welcome to week 17!',
      body: expect.any(String),
      user_id: USER,
      scheduled_at: new Date(2026, 11, 15, 9, 0).toISOString(),
      deep_link: 'pregnancyai://PregnancyWeek',
      read_status: 'unread',
    });
    // Details stay hidden on a secure lock screen.
    expect(notification.android.visibility).toBe(0);
  });

  test('permission denied: nothing is scheduled', async () => {
    notifee.getNotificationSettings.mockResolvedValue({
      authorizationStatus: AuthorizationStatus.DENIED,
    });
    const result = await sync();
    expect(result.permission).toBe('denied');
    expect(notifee.createTriggerNotification).not.toHaveBeenCalled();
  });

  test('syncing twice does not create duplicates', async () => {
    await sync();
    const first = createdIds().length;
    await sync();
    expect(createdIds().length).toBe(first);
    expect(new Set(scheduled).size).toBe(scheduled.size);
  });

  test('switching one category off cancels only that category', async () => {
    await sync();
    await sync(prefs({categories: {weeklyUpdate: false, medications: false}}));
    expect([...scheduled].some(id => id.startsWith('smart-weekly_update'))).toBe(
      false,
    );
    expect([...scheduled].some(id => id.startsWith('medicine-'))).toBe(false);
    expect(scheduled.has('appointment-a1-1day')).toBe(true);
    expect(
      [...scheduled].some(id => id.startsWith('smart-baby_development')),
    ).toBe(true);
  });

  test('a category switched off blocks screens from scheduling it', async () => {
    await sync(prefs({categories: {appointments: false}}));
    await expect(
      scheduleAppointmentReminders('a2', 'Dr. Rao', '2026-12-22', '10:00 AM'),
    ).rejects.toThrow('Appointment reminders are turned off');
  });

  test('a changed due date replaces the old week notifications', async () => {
    await sync();
    await sync(prefs(), {...healthData, pregnancyDueDate: '2027-06-08'});
    expect(scheduled.has('smart-weekly_update-w22')).toBe(false);
    expect(scheduled.has('smart-weekly_update-w16')).toBe(true);
  });

  test('the week changes: past notifications move into the history', async () => {
    await sync();
    const later = new Date(2026, 11, 15, 10, 0);
    jest.setSystemTime(later);
    await sync(prefs(), healthData, later);
    const history = await loadHistory(USER);
    expect(history.map(entry => entry.notification_id)).toContain(
      'smart-weekly_update-w17',
    );
    expect(history[0].read_status).toBe('unread');
    const read = await markRead(USER, ['smart-weekly_update-w17']);
    expect(
      read.find(entry => entry.notification_id === 'smart-weekly_update-w17')
        .read_status,
    ).toBe('read');
  });

  test('log out cancels everything; logging back in restores it', async () => {
    await sync();
    await cancelAllNotifications();
    expect(scheduled.size).toBe(0);
    await sync();
    expect(scheduled.has('smart-weekly_update-w17')).toBe(true);
    expect(scheduled.has('appointment-a1-1day')).toBe(true);
    expect(scheduled.has('medicine-m1-daily')).toBe(true);
  });

  test('a time zone change re-syncs (the inputs key changes)', () => {
    const here = new Date(2026, 11, 9, 12);
    const elsewhere = new Date(2026, 11, 9, 12);
    elsewhere.getTimezoneOffset = () => here.getTimezoneOffset() - 330;
    expect(notificationInputsKey(healthData, here)).not.toBe(
      notificationInputsKey(healthData, elsewhere),
    );
  });

  test('tapping a notification opens its screen and marks it read', async () => {
    await sync();
    await handleNotificationEvent({
      type: 1, // EventType.PRESS
      detail: {
        notification: {
          id: 'appointment-a1-1day',
          data: {
            notification_id: 'appointment-a1-1day',
            notification_type: 'appointment_reminder',
            title: 'Your appointment is in 1 day',
            body: 'Dr. Rao',
            user_id: USER,
            scheduled_at: new Date(2026, 11, 19, 10).toISOString(),
            deep_link: 'pregnancyai://Appointment',
            read_status: 'unread',
          },
        },
      },
    });
    expect(navigationRef.navigate).toHaveBeenCalledWith('Appointment');
    const history = await loadHistory(USER);
    expect(history[0]).toMatchObject({
      notification_id: 'appointment-a1-1day',
      read_status: 'read',
    });
  });

  test("another account's notification is not opened", async () => {
    await sync();
    await handleNotificationEvent({
      type: 1,
      detail: {
        notification: {
          data: {
            notification_id: 'x',
            user_id: 'someone-else',
            deep_link: 'pregnancyai://Medicines',
          },
        },
      },
    });
    expect(navigationRef.navigate).not.toHaveBeenCalled();
  });
});
