import AsyncStorage from '@react-native-async-storage/async-storage';

// Notification history for the in-app Notifications screen, kept on this
// phone per account: notifications that were delivered (or whose scheduled
// time has passed) with their read status.
const KEY_PREFIX = '@pregnancy_aico/notifications';
const MAX_HISTORY = 60;

const historyKeyFor = userId => `${KEY_PREFIX}/${userId}/history`;
const planKeyFor = userId => `${KEY_PREFIX}/${userId}/plan`;

const readJson = async (key, fallback) => {
  try {
    const saved = await AsyncStorage.getItem(key);
    const parsed = saved ? JSON.parse(saved) : fallback;
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
};

// One entry per notification and day, so a daily reminder shows once a day.
const entryKey = entry =>
  `${entry.notification_id}@${(entry.scheduled_at || '').slice(0, 10)}`;

export const loadHistory = userId =>
  userId ? readJson(historyKeyFor(userId), []) : Promise.resolve([]);

const saveHistory = (userId, history) =>
  AsyncStorage.setItem(historyKeyFor(userId), JSON.stringify(history));

// Adds entries (payloads as in notificationPayload.js); keeps read status of
// entries already there. Returns the new history, newest first.
export const addToHistory = async (userId, entries) => {
  if (!userId || !entries.length) {
    return loadHistory(userId);
  }
  const history = await loadHistory(userId);
  const byKey = new Map(history.map(entry => [entryKey(entry), entry]));
  entries.forEach(entry => {
    if (entry?.notification_id && entry.user_id === userId) {
      const key = entryKey(entry);
      byKey.set(key, {...entry, read_status: byKey.get(key)?.read_status || entry.read_status || 'unread'});
    }
  });
  const next = [...byKey.values()]
    .sort((a, b) => (b.scheduled_at || '').localeCompare(a.scheduled_at || ''))
    .slice(0, MAX_HISTORY);
  await saveHistory(userId, next);
  return next;
};

export const markRead = async (userId, notificationIds) => {
  const ids = new Set(notificationIds);
  const history = await loadHistory(userId);
  const next = history.map(entry =>
    ids.has(entry.notification_id) ? {...entry, read_status: 'read'} : entry,
  );
  await saveHistory(userId, next);
  return next;
};

export const removeFromHistory = async (userId, notificationId) => {
  const history = await loadHistory(userId);
  await saveHistory(
    userId,
    history.filter(entry => entry.notification_id !== notificationId),
  );
};

export const markAllRead = async userId => {
  const history = await loadHistory(userId);
  const next = history.map(entry => ({...entry, read_status: 'read'}));
  await saveHistory(userId, next);
  return next;
};

// The plan last scheduled, so items whose time has passed can be moved
// into the history on the next sync.
export const loadSavedPlan = userId =>
  userId ? readJson(planKeyFor(userId), []) : Promise.resolve([]);

export const savePlan = (userId, payloads) =>
  AsyncStorage.setItem(planKeyFor(userId), JSON.stringify(payloads));
