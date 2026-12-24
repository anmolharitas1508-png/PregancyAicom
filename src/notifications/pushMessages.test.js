import notifee from '@notifee/react-native';
import messaging from '@react-native-firebase/messaging';
import {openFromNotification} from './notificationNavigation';
import {setNotificationUser} from './notificationPayload';
import {
  listenForPushes,
  payloadFromPush,
  showBackgroundPush,
  showForegroundPush,
} from './pushMessages';

jest.mock('./notificationNavigation', () => ({
  openFromNotification: jest.fn(async () => true),
}));
jest.mock('@react-native-firebase/messaging', () => {
  const client = {
    onMessage: jest.fn(() => jest.fn()),
    onNotificationOpenedApp: jest.fn(() => jest.fn()),
    getInitialNotification: jest.fn(async () => null),
  };
  return {__esModule: true, default: () => client};
});

const data = {
  notification_id: 'n1',
  notification_type: 'weekly_update',
  title: 'Week 17',
  body: 'Hello',
  user_id: 'u1',
  deep_link: 'pregnancyai://PregnancyWeek',
};
let display;

beforeEach(() => {
  jest.clearAllMocks();
  display = jest.spyOn(notifee, 'displayNotification').mockResolvedValue('n1');
  setNotificationUser('u1');
});

test('shows a data-only push in the background', async () => {
  await expect(showBackgroundPush({data})).resolves.toBe(true);
  expect(display.mock.calls[0][0]).toMatchObject({
    id: 'n1',
    title: 'Week 17',
    android: {channelId: 'pregnancy-updates'},
  });
});

test('leaves pushes the system already shows alone in the background', async () => {
  await showBackgroundPush({data, notification: {title: 'Week 17'}});
  expect(display).not.toHaveBeenCalled();
});

test('shows a plain test push in the foreground', async () => {
  await showForegroundPush({
    messageId: 'm1',
    notification: {title: 'Test notification', body: 'It works'},
  });
  expect(display.mock.calls[0][0]).toMatchObject({
    id: 'm1',
    title: 'Test notification',
  });
});

test('ignores a push for another account, and empty ones', async () => {
  await showForegroundPush({data: {...data, user_id: 'u2'}});
  await showForegroundPush({data: {}});
  expect(display).not.toHaveBeenCalled();
});

test('understands the field names of GET /notifications', () => {
  expect(
    payloadFromPush({data: {id: 'a', kind: 'x', route: 'KickCounter'}}),
  ).toMatchObject({
    notification_id: 'a',
    notification_type: 'x',
    deep_link: 'pregnancyai://KickCounter',
  });
});

test('a tap opens the linked screen, also when it started the app', async () => {
  const client = messaging();
  client.getInitialNotification.mockResolvedValueOnce({data});
  const onActivity = jest.fn();
  listenForPushes(onActivity);
  await new Promise(resolve => setImmediate(resolve));
  expect(openFromNotification).toHaveBeenCalledTimes(1);
  await client.onNotificationOpenedApp.mock.calls[0][0]({data});
  expect(openFromNotification.mock.calls[1][0].data.deep_link).toBe(
    'pregnancyai://PregnancyWeek',
  );
  expect(onActivity).toHaveBeenCalledTimes(2);
});
