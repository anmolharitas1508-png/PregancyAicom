import notifee, {AndroidStyle, AndroidVisibility} from '@notifee/react-native';
import {DEEP_LINKS, NOTIFICATION_TYPES as T} from './notificationPreferences';

export const DEEP_LINK_SCHEME = 'pregnancyai://';
export const UPDATES_CHANNEL_ID = 'pregnancy-updates';
export const REMINDERS_CHANNEL_ID = 'health-reminders';

// Types sent on the quieter "Pregnancy updates" channel; the rest
// (reminders the user set up) use "Health reminders".
const UPDATE_TYPES = new Set([
  T.weeklyUpdate,
  T.babyDevelopment,
  T.milestone,
  T.trimester,
  T.countdown,
  T.dailyTip,
  T.personalizedTip,
  T.weeklySummary,
  T.postpartum,
]);

// The signed-in account, set by NotificationSync, so every payload says
// whose it is (history is per account, and a notification left over from
// another account is ignored).
let currentUserId = null;
export const setNotificationUser = userId => {
  currentUserId = userId || null;
};
export const getNotificationUser = () => currentUserId;

export const toDeepLink = route => `${DEEP_LINK_SCHEME}${route}`;
export const routeFromDeepLink = link =>
  typeof link === 'string' && link.startsWith(DEEP_LINK_SCHEME)
    ? link.slice(DEEP_LINK_SCHEME.length) || null
    : null;

// The `data` every notification carries (notifee data values are strings).
export const buildPayload = ({
  id,
  type,
  title,
  body,
  timestamp,
  deepLink,
  userId = currentUserId,
}) => ({
  notification_id: id,
  notification_type: type,
  title,
  body,
  user_id: userId || '',
  scheduled_at: new Date(timestamp).toISOString(),
  deep_link: toDeepLink(deepLink || DEEP_LINKS[type] || 'Home'),
  read_status: 'unread',
});

// A notifee notification for a payload. Visibility is PRIVATE: on a locked
// phone with a secure lock screen Android shows only the app name and
// "Contents hidden", so pregnancy and health details stay private.
export const buildNotification = (payload, extraData = {}) => ({
  id: payload.notification_id,
  title: payload.title,
  body: payload.body,
  data: {...payload, ...extraData},
  android: {
    channelId: UPDATE_TYPES.has(payload.notification_type)
      ? UPDATES_CHANNEL_ID
      : REMINDERS_CHANNEL_ID,
    visibility: AndroidVisibility.PRIVATE,
    pressAction: {id: 'default', launchActivity: 'default'},
    style: {type: AndroidStyle.BIGTEXT, text: payload.body},
  },
});

export const ensureChannels = async () => {
  await notifee.createChannel({
    id: UPDATES_CHANNEL_ID,
    name: 'Pregnancy updates',
    description: 'Weekly progress, milestones, tips and summaries.',
  });
  await notifee.createChannel({
    id: REMINDERS_CHANNEL_ID,
    name: 'Health reminders',
    description: 'Appointments, scans, medicines and other reminders you set.',
  });
};

// The signed-in account's preferences, set by NotificationSync, so screens
// that schedule their own reminders (appointments, medicines) respect the
// category switches. Before they are loaded everything is allowed.
let activePreferences = null;
export const setActivePreferences = preferences => {
  activePreferences = preferences || null;
};

export const isCategoryAllowed = key =>
  !activePreferences ||
  Boolean(
    activePreferences.enabled &&
      (key == null || activePreferences.categories?.[key]),
  );

export const assertCategoryAllowed = (key, label) => {
  if (!isCategoryAllowed(key)) {
    throw new Error(
      `${label} are turned off. Turn them on in Notification settings.`,
    );
  }
};
