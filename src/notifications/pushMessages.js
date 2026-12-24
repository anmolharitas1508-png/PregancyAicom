import {getApps} from '@react-native-firebase/app';
import messaging from '@react-native-firebase/messaging';
import notifee from '@notifee/react-native';
import {openFromNotification} from './notificationNavigation';
import {
  buildNotification,
  DEEP_LINK_SCHEME,
  ensureChannels,
  getNotificationUser,
  toDeepLink,
} from './notificationPayload';

// Pushes from the server (FCM). The payload is described in
// docs/notifications-backend-api.md. `id`, `kind` and `route`, the names
// GET /notifications uses, are understood too.
export const payloadFromPush = message => {
  const data = message?.data || {};
  const link = data.deep_link || data.route || 'Notifications';
  return {
    notification_id: String(
      data.notification_id || data.id || message?.messageId || Date.now(),
    ),
    notification_type: String(data.notification_type || data.kind || ''),
    title: String(data.title || message?.notification?.title || ''),
    body: String(data.body || message?.notification?.body || ''),
    user_id: String(data.user_id || getNotificationUser() || ''),
    scheduled_at: String(
      data.scheduled_at ||
        new Date(message?.sentTime || Date.now()).toISOString(),
    ),
    deep_link: link.startsWith(DEEP_LINK_SCHEME) ? link : toDeepLink(link),
    read_status: 'unread',
  };
};

const show = async message => {
  const payload = payloadFromPush(message);
  if (!payload.title && !payload.body) {
    return false;
  }
  await ensureChannels();
  await notifee.displayNotification(buildNotification(payload));
  return true;
};

// While the app is open the system shows nothing by itself. A push left
// over for another account on this phone is ignored.
export const showForegroundPush = async message => {
  const current = getNotificationUser();
  const owner = message?.data?.user_id;
  if (owner && current && owner !== current) {
    return false;
  }
  return show(message);
};

// In the background the system shows pushes with a `notification` block;
// data-only ones are shown here.
export const showBackgroundPush = async message =>
  message?.notification ? false : show(message);

export const openPush = message =>
  message
    ? openFromNotification({data: payloadFromPush(message)})
    : Promise.resolve(false);

// Must run in index.js, before the app is registered.
export const registerBackgroundPushHandler = () => {
  if (getApps().length) {
    messaging().setBackgroundMessageHandler(showBackgroundPush);
  }
};

// Pushes that arrive or are tapped while the app runs, and the one that
// opened it. `onActivity` runs after each, e.g. to refresh the badge.
export const listenForPushes = onActivity => {
  const client = messaging();
  const handle = action => message =>
    action(message)
      .catch(error => {
        if (__DEV__) {
          console.warn(`[FCM] Could not handle a push: ${error?.message}`);
        }
      })
      .then(onActivity);
  const unsubscribeMessage = client.onMessage(handle(showForegroundPush));
  const unsubscribeOpened = client.onNotificationOpenedApp(handle(openPush));
  client
    .getInitialNotification()
    .then(message => (message ? handle(openPush)(message) : null))
    .catch(() => {});
  return () => {
    unsubscribeMessage();
    unsubscribeOpened();
  };
};
