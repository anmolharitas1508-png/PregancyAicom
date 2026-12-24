import React from 'react';
import ReactTestRenderer, {act} from 'react-test-renderer';
import {Alert, FlatList, Switch, Text} from 'react-native';
import NotificationSettingsScreen from './NotificationSettingsScreen';
import NotificationsScreen, {formatWhen} from './NotificationsScreen';
import {ThemeProvider} from '../state/ThemeContext';
import {createDefaultNotificationPreferences} from '../notifications/notificationPreferences';

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(() => Promise.resolve(null)),
    setItem: jest.fn(() => Promise.resolve()),
  },
}));

jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);

let mockState;
jest.mock('../notifications/NotificationProvider', () => ({
  useNotifications: () => mockState,
}));

const applyUpdate = change => {
  mockState.preferences =
    typeof change === 'function' ? change(mockState.preferences) : change;
};

beforeEach(() => {
  mockState = {
    preferences: createDefaultNotificationPreferences(),
    updatePreferences: jest.fn(applyUpdate),
    permission: 'granted',
    requestPermission: jest.fn(async () => 'granted'),
    history: [],
    unreadCount: 0,
    historyLoading: false,
    historyLoadingMore: false,
    historyError: false,
    markRead: jest.fn(async () => {}),
    markAllRead: jest.fn(async () => {}),
    deleteNotification: jest.fn(async () => {}),
    refreshHistory: jest.fn(async () => {}),
    loadMoreHistory: jest.fn(async () => {}),
    setNotificationsScreenActive: jest.fn(),
  };
});

const render = element => {
  let renderer;
  act(() => {
    renderer = ReactTestRenderer.create(<ThemeProvider>{element}</ThemeProvider>);
  });
  return renderer;
};
const texts = renderer =>
  renderer.root
    .findAllByType(Text)
    .map(node => [].concat(node.props.children).join(''));
const switchFor = (renderer, label) =>
  renderer.root.find(
    node => node.type === Switch && node.props.accessibilityLabel === label,
  );

describe('NotificationSettingsScreen', () => {
  const navigation = {navigate: jest.fn(), goBack: jest.fn(), canGoBack: () => true};

  test('shows every category with its switch', () => {
    const renderer = render(<NotificationSettingsScreen navigation={navigation} />);
    const shown = texts(renderer);
    [
      'Weekly progress',
      'Baby development',
      'Milestones',
      'Trimester changes',
      'Due date countdown',
      'Appointments',
      'Scans',
      'Medications',
      'Kick count',
      'Daily pregnancy tip',
      'Water reminders',
      'Journal reminder',
      'Tips for your stage',
      'Weekly summary',
      'Notifications allowed',
    ].forEach(label => expect(shown).toContain(label));
  });

  test('turning one category off saves it', () => {
    const renderer = render(<NotificationSettingsScreen navigation={navigation} />);
    act(() => switchFor(renderer, 'Daily pregnancy tip').props.onValueChange(false));
    expect(mockState.preferences.categories.dailyTip).toBe(false);
    expect(mockState.preferences.categories.weeklyUpdate).toBe(true);
  });

  test('kick count asks for the doctor confirmation first', () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const renderer = render(<NotificationSettingsScreen navigation={navigation} />);
    act(() => switchFor(renderer, 'Kick count').props.onValueChange(true));
    expect(mockState.preferences.categories.kickCount).toBe(false);
    const buttons = alert.mock.calls[0][2];
    act(() => buttons[1].onPress());
    expect(mockState.preferences).toMatchObject({
      kickCountAdvised: true,
      categories: expect.objectContaining({kickCount: true}),
    });
    alert.mockRestore();
  });

  test('denied permission offers the phone settings', () => {
    mockState.permission = 'denied';
    const renderer = render(<NotificationSettingsScreen navigation={navigation} />);
    expect(texts(renderer)).toEqual(
      expect.arrayContaining(['Notifications are blocked', 'Open settings']),
    );
  });
});

describe('NotificationsScreen', () => {
  const navigation = {navigate: jest.fn(), goBack: jest.fn(), canGoBack: () => true};

  test('lists history, unread first state, and opens the linked screen', async () => {
    mockState.history = [
      {
        notification_id: 'smart-weekly_update-w17',
        notification_type: 'weekly_update',
        title: '🎉 Welcome to week 17!',
        body: "You've completed week 16.",
        user_id: 'u',
        scheduled_at: new Date().toISOString(),
        deep_link: 'pregnancyai://PregnancyWeek',
        read_status: 'unread',
      },
    ];
    mockState.unreadCount = 1;
    const renderer = render(<NotificationsScreen navigation={navigation} />);
    expect(texts(renderer)).toEqual(
      expect.arrayContaining(['🎉 Welcome to week 17!', 'Mark all as read']),
    );
    const card = renderer.root.find(
      node =>
        node.props.accessibilityRole === 'button' &&
        typeof node.props.accessibilityLabel === 'string' &&
        node.props.accessibilityLabel.startsWith('Unread. 🎉') &&
        node.props.onPress,
    );
    await act(async () => card.props.onPress());
    expect(mockState.markRead).toHaveBeenCalledWith(['smart-weekly_update-w17']);
    expect(navigation.navigate).toHaveBeenCalledWith('PregnancyWeek');
  });

  test('deletes a notification after confirming', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    mockState.history = [
      {
        notification_id: 'n1',
        notification_type: 'x',
        title: 'Hello',
        body: 'Body',
        scheduled_at: new Date().toISOString(),
        read_status: 'read',
      },
    ];
    const renderer = render(<NotificationsScreen navigation={navigation} />);
    act(() =>
      renderer.root
        .findAll(
          node =>
            node.props.accessibilityLabel === 'Delete Hello' &&
            node.props.onPress,
        )[0]
        .props.onPress(),
    );
    expect(mockState.deleteNotification).not.toHaveBeenCalled();
    await act(async () => alert.mock.calls[0][2][1].onPress());
    expect(mockState.deleteNotification).toHaveBeenCalledWith('n1');
    alert.mockRestore();
  });

  test('empty history shows a friendly message', () => {
    const renderer = render(<NotificationsScreen navigation={navigation} />);
    expect(texts(renderer)).toContain('No notifications yet');
  });

  test('refreshes when opened and loads another page at the list end', () => {
    const renderer = render(<NotificationsScreen navigation={navigation} />);
    const list = renderer.root.findByType(FlatList);

    expect(mockState.refreshHistory).toHaveBeenCalled();
    act(() => list.props.onEndReached());
    expect(mockState.loadMoreHistory).toHaveBeenCalled();
  });

  test('formats when a notification arrived', () => {
    const now = new Date(2026, 11, 9, 15);
    expect(formatWhen(new Date(2026, 11, 9, 14, 30).toISOString(), now)).toBe(
      'Just now',
    );
    expect(formatWhen(new Date(2026, 11, 8, 9).toISOString(), now)).toBe(
      'Yesterday',
    );
    expect(formatWhen(new Date(2026, 11, 6, 9).toISOString(), now)).toBe(
      '3 days ago',
    );
  });
});
