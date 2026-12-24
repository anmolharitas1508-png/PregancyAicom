import {createNavigationContainerRef} from '@react-navigation/native';
import {EventType} from '@notifee/react-native';
import {handleMedicineReminderExpiryEvent} from '../utils/reminders';
import {addToHistory, markRead} from './notificationHistory';
import {getNotificationUser, routeFromDeepLink} from './notificationPayload';

export const navigationRef = createNavigationContainerRef();

// A tapped notification waits here until its account is signed in and its
// screen is in the navigator (a cold start shows the splash/login first).
let pending = null;

export const openPendingNotification = () => {
  if (!pending || !navigationRef.isReady()) {
    return false;
  }
  if (pending.userId && pending.userId !== getNotificationUser()) {
    return false;
  }
  const routeNames = navigationRef.getRootState()?.routeNames || [];
  if (!routeNames.includes(pending.route)) {
    return false;
  }
  const {route} = pending;
  pending = null;
  navigationRef.navigate(route);
  return true;
};

const historyEntry = (data, readStatus) => ({
  notification_id: data.notification_id,
  notification_type: data.notification_type,
  title: data.title,
  body: data.body,
  user_id: data.user_id,
  scheduled_at: data.scheduled_at,
  deep_link: data.deep_link,
  read_status: readStatus,
});

// Remember a tapped notification and open its screen when possible.
export const openFromNotification = async notification => {
  const data = notification?.data;
  const route = routeFromDeepLink(data?.deep_link);
  if (!route) {
    return false;
  }
  pending = {route, userId: data.user_id || null};
  if (data.notification_id && data.user_id) {
    await addToHistory(data.user_id, [historyEntry(data, 'read')]);
    // addToHistory keeps an existing status; tapping means it was read.
    await markRead(data.user_id, [data.notification_id]);
  }
  return openPendingNotification();
};

// Listeners of the in-app history (NotificationProvider) hear about
// deliveries and taps so the list and unread dot stay current.
const listeners = new Set();
export const onNotificationActivity = listener => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const notifyListeners = () => listeners.forEach(listener => listener());

// One handler for foreground and background notifee events.
export const handleNotificationEvent = async event => {
  await handleMedicineReminderExpiryEvent(event);
  const notification = event.detail?.notification;
  const data = notification?.data;
  if (event.type === EventType.PRESS) {
    await openFromNotification(notification);
    notifyListeners();
  } else if (
    event.type === EventType.DELIVERED &&
    data?.notification_id &&
    data.user_id
  ) {
    await addToHistory(data.user_id, [historyEntry(data, 'unread')]);
    notifyListeners();
  }
};
