import notifee from '@notifee/react-native';
import messaging from '@react-native-firebase/messaging';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {AppState, Platform} from 'react-native';
import {useAuth} from '../state/AuthContext';
import {useHealthData} from '../state/HealthDataContext';
import {registerFcmDeviceToken} from '../services/deviceTokenService';
import {
  deleteNotification as deleteServerNotification,
  getUnreadNotificationCount,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/api/notificationService';
import {
  loadHistory,
  markAllRead as markAllReadStored,
  markRead as markReadStored,
  removeFromHistory,
} from './notificationHistory';
import {
  handleNotificationEvent,
  onNotificationActivity,
  openFromNotification,
  openPendingNotification,
} from './notificationNavigation';
import {DEEP_LINK_SCHEME, toDeepLink} from './notificationPayload';
import {listenForPushes} from './pushMessages';
import {normalizeNotificationPreferences} from './notificationPreferences';
import {
  cancelAllNotifications,
  getPermissionStatus,
  requestPermission as requestDevicePermission,
  syncNotifications,
} from './notificationScheduler';

const NotificationContext = createContext(null);

const localDay = date =>
  `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;

const UNREAD_COUNT_POLL_INTERVAL_MS = 60 * 1000;

const deepLinkForRoute = route => {
  if (typeof route !== 'string' || !route) {
    return null;
  }
  return route.startsWith(DEEP_LINK_SCHEME) ? route : toDeepLink(route);
};

const historyEntryFromApi = (item, userId) => ({
  notification_id: item.id,
  notification_type: item.kind,
  title: item.title,
  body: item.body,
  user_id: userId,
  scheduled_at: item.created_at,
  deep_link: deepLinkForRoute(item.route),
  read_status: item.read ? 'read' : 'unread',
  server_notification: true,
});

const isNotificationPage = page =>
  Array.isArray(page?.items) &&
  Number.isInteger(page?.unread_count) &&
  (page.next_cursor === null || typeof page.next_cursor === 'string');

// Only what the plan depends on, so typing in an unrelated tracker does not
// re-sync notifications.
export const notificationInputsKey = (healthData, now = new Date()) =>
  JSON.stringify({
    preferences: healthData?.notificationPreferences,
    dueDate: healthData?.pregnancyDueDate,
    lmpDate: healthData?.pregnancyLmpDate,
    datingMethod: healthData?.pregnancyDatingMethod,
    postpartumStartDate: healthData?.postpartumStartDate,
    appointments: (healthData?.appointments || []).map(item => [
      item.id,
      item.date,
      item.time,
      item.status,
      item.reminderTiming,
    ]),
    medicines: (healthData?.medicines || []).map(item => [
      item.id,
      item.active,
      item.time,
      item.startDate,
      item.endDate,
    ]),
    scans: (healthData?.ultrasoundRecords || []).map(item => [
      item.id,
      item.date,
    ]),
    journalDays: (healthData?.pregnancyJournalEntries || []).map(
      item => item.date,
    ),
    // A new day or a new time zone changes what is due and when.
    day: localDay(now),
    timezoneOffset: now.getTimezoneOffset(),
  });

export const NotificationProvider = ({children}) => {
  const {user} = useAuth();
  const {healthData, hydrated, updateHealthData} = useHealthData();
  const userId = user?.uid || null;
  const [history, setHistory] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyLoadingMore, setHistoryLoadingMore] = useState(false);
  const [historyError, setHistoryError] = useState(false);
  const [permission, setPermission] = useState(null);
  const [foregroundTick, setForegroundTick] = useState(0);
  const queue = useRef(Promise.resolve());
  const previousUserId = useRef(userId);
  const latest = useRef({userId, healthData});
  const historyCursor = useRef(null);
  const historyRequestId = useRef(0);
  const loadingMoreHistory = useRef(false);
  const notificationsScreenActive = useRef(false);
  latest.current = {userId, healthData};

  const preferences = useMemo(
    () => normalizeNotificationPreferences(healthData.notificationPreferences),
    [healthData.notificationPreferences],
  );

  useEffect(() => {
    if (!userId) {
      return undefined;
    }

    let active = true;
    const syncToken = token => {
      if (!active) {
        return;
      }
      registerFcmDeviceToken(token).catch(error => {
        if (__DEV__) {
          console.warn(
            `[FCM] Device registration failed (${
              error?.status ?? error?.code ?? 'unknown'
            }).`,
          );
        }
      });
    };

    const client = messaging();
    const unsubscribe = client.onTokenRefresh(syncToken);
    const loadToken = async () => {
      if (
        Platform.OS === 'ios' &&
        !client.isDeviceRegisteredForRemoteMessages
      ) {
        await client.registerDeviceForRemoteMessages();
      }
      syncToken(await client.getToken());
    };
    loadToken().catch(error => {
      if (__DEV__) {
        console.warn(
          `[FCM] Could not get a device token (${
            error?.code ?? 'unknown'
          }).`,
        );
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [userId]);

  const refreshHistory = useCallback(async () => {
    const id = latest.current.userId;
    if (!id) {
      setHistory([]);
      setUnreadCount(0);
      historyCursor.current = null;
      return [];
    }

    const requestId = ++historyRequestId.current;
    historyCursor.current = null;
    loadingMoreHistory.current = false;
    setHistoryLoading(true);
    setHistoryLoadingMore(false);
    try {
      const page = await listNotifications();
      if (!isNotificationPage(page)) {
        throw new Error('The server returned an invalid notifications page.');
      }
      if (
        latest.current.userId !== id ||
        historyRequestId.current !== requestId
      ) {
        return [];
      }
      const next = page.items.map(item => historyEntryFromApi(item, id));
      setHistory(next);
      setUnreadCount(page.unread_count);
      historyCursor.current = page.next_cursor;
      setHistoryError(false);
      return next;
    } catch (error) {
      const local = await loadHistory(id);
      if (
        latest.current.userId === id &&
        historyRequestId.current === requestId
      ) {
        setHistory(local);
        setUnreadCount(
          local.filter(entry => entry.read_status !== 'read').length,
        );
        historyCursor.current = null;
        setHistoryError(true);
        if (__DEV__) {
          console.warn(
            `[Notifications] Could not sync history (${
              error?.status ?? error?.code ?? 'unknown'
            }); using saved notifications.`,
          );
        }
      }
      return local;
    } finally {
      if (
        latest.current.userId === id &&
        historyRequestId.current === requestId
      ) {
        setHistoryLoading(false);
      }
    }
  }, []);

  const refreshUnreadCount = useCallback(async () => {
    const id = latest.current.userId;
    if (!id) {
      setUnreadCount(0);
      return 0;
    }

    try {
      const result = await getUnreadNotificationCount();
      if (!Number.isInteger(result?.unread_count)) {
        throw new Error('The server returned an invalid unread count.');
      }
      if (latest.current.userId === id) {
        setUnreadCount(result.unread_count);
      }
      return result.unread_count;
    } catch (error) {
      const local = await loadHistory(id);
      if (latest.current.userId === id) {
        setUnreadCount(
          local.filter(entry => entry.read_status !== 'read').length,
        );
      }
      if (__DEV__) {
        console.warn(
          `[Notifications] Could not refresh unread count (${
            error?.status ?? error?.code ?? 'unknown'
          }); using saved notifications.`,
        );
      }
      return null;
    }
  }, []);

  const loadMoreHistory = useCallback(async () => {
    const id = latest.current.userId;
    const cursor = historyCursor.current;
    const requestId = historyRequestId.current;
    if (!id || !cursor || loadingMoreHistory.current) {
      return;
    }

    loadingMoreHistory.current = true;
    setHistoryLoadingMore(true);
    try {
      const page = await listNotifications({cursor});
      if (!isNotificationPage(page)) {
        throw new Error('The server returned an invalid notifications page.');
      }
      if (
        latest.current.userId !== id ||
        historyRequestId.current !== requestId
      ) {
        return;
      }
      const next = page.items.map(item => historyEntryFromApi(item, id));
      setHistory(current => {
        const byId = new Map(
          current.map(entry => [entry.notification_id, entry]),
        );
        next.forEach(entry => byId.set(entry.notification_id, entry));
        return [...byId.values()];
      });
      setUnreadCount(page.unread_count);
      historyCursor.current = page.next_cursor;
      setHistoryError(false);
    } catch (error) {
      if (
        latest.current.userId === id &&
        historyRequestId.current === requestId
      ) {
        setHistoryError(true);
        if (__DEV__) {
          console.warn(
            `[Notifications] Could not load another page (${
              error?.status ?? error?.code ?? 'unknown'
            }).`,
          );
        }
      }
    } finally {
      if (historyRequestId.current === requestId) {
        loadingMoreHistory.current = false;
        setHistoryLoadingMore(false);
      }
    }
  }, []);

  const setNotificationsScreenActive = useCallback(isActive => {
    notificationsScreenActive.current = isActive;
  }, []);

  const refreshAfterNotificationActivity = useCallback(() => {
    refreshUnreadCount();
    if (notificationsScreenActive.current) {
      refreshHistory();
    }
  }, [refreshHistory, refreshUnreadCount]);

  const refreshPermission = useCallback(async () => {
    try {
      setPermission(await getPermissionStatus());
    } catch {
      setPermission(null);
    }
  }, []);

  // Runs one sync at a time, with the newest data.
  const runSync = useCallback(() => {
    queue.current = queue.current
      .then(async () => {
        const {userId: id, healthData: data} = latest.current;
        if (!id) {
          return;
        }
        await syncNotifications({
          userId: id,
          healthData: data,
          preferences: data.notificationPreferences,
        });
      })
      .catch(error => {
        if (__DEV__) {
          console.log(`Notification sync failed: ${error?.message}`);
        }
      })
      .then(refreshUnreadCount)
      .then(refreshPermission);
    return queue.current;
  }, [refreshUnreadCount, refreshPermission]);

  // Sign-out: cancel everything of the previous account on this phone.
  useEffect(() => {
    if (previousUserId.current && previousUserId.current !== userId) {
      queue.current = queue.current
        .then(cancelAllNotifications)
        .catch(() => {});
      setHistory([]);
      setUnreadCount(0);
      historyCursor.current = null;
      historyRequestId.current += 1;
      loadingMoreHistory.current = false;
      setHistoryLoading(false);
      setHistoryLoadingMore(false);
      setHistoryError(false);
    }
    previousUserId.current = userId;
  }, [userId]);

  const inputsKey = hydrated && userId ? notificationInputsKey(healthData) : '';
  useEffect(() => {
    if (inputsKey) {
      runSync();
    }
  }, [inputsKey, foregroundTick, runSync]);

  // Keep the badge current while active without repeatedly fetching full pages.
  useEffect(() => {
    let interval;
    const stopPolling = () => {
      if (interval) {
        clearInterval(interval);
        interval = null;
      }
    };
    const startPolling = () => {
      if (!userId || interval) {
        return;
      }
      refreshUnreadCount();
      interval = setInterval(
        refreshUnreadCount,
        UNREAD_COUNT_POLL_INTERVAL_MS,
      );
    };
    if (AppState.currentState === 'active') {
      startPolling();
    }
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') {
        setForegroundTick(tick => tick + 1);
        openPendingNotification();
        startPolling();
      } else {
        stopPolling();
      }
    });
    return () => {
      stopPolling();
      subscription.remove();
    };
  }, [userId, refreshUnreadCount]);

  useEffect(() => {
    const unsubscribeEvents = notifee.onForegroundEvent(handleNotificationEvent);
    const unsubscribeActivity = onNotificationActivity(
      refreshAfterNotificationActivity,
    );
    // Opened from a notification while the app was closed.
    notifee
      .getInitialNotification()
      .then(initial =>
        initial ? openFromNotification(initial.notification) : null,
      )
      .catch(() => {});
    return () => {
      unsubscribeEvents();
      unsubscribeActivity();
    };
  }, [refreshAfterNotificationActivity]);

  // Pushes from the server.
  useEffect(
    () =>
      userId ? listenForPushes(refreshAfterNotificationActivity) : undefined,
    [userId, refreshAfterNotificationActivity],
  );

  // A tapped notification waits for sign-in and the account's data.
  useEffect(() => {
    if (hydrated && userId) {
      openPendingNotification();
    }
  }, [hydrated, userId]);

  const updatePreferences = useCallback(
    change =>
      updateHealthData('notificationPreferences', current => {
        const base = normalizeNotificationPreferences(current);
        const next = typeof change === 'function' ? change(base) : change;
        return normalizeNotificationPreferences({
          ...next,
          updatedAt: new Date().toISOString(),
        });
      }),
    [updateHealthData],
  );

  const requestPermission = useCallback(async () => {
    const status = await requestDevicePermission();
    setPermission(status);
    await runSync();
    return status;
  }, [runSync]);

  const markRead = useCallback(
    async ids => {
      if (userId) {
        const idsToMark = new Set(ids);
        const serverEntries = history.filter(
          entry =>
            entry.server_notification &&
            idsToMark.has(entry.notification_id),
        );
        await Promise.all(
          serverEntries.map(entry =>
            markNotificationRead(entry.notification_id),
          ),
        );
        await markReadStored(userId, ids);
        setHistory(current =>
          current.map(entry =>
            idsToMark.has(entry.notification_id)
              ? {...entry, read_status: 'read'}
              : entry,
          ),
        );
        setUnreadCount(count =>
          Math.max(
            0,
            count -
              history.filter(
                entry =>
                  idsToMark.has(entry.notification_id) &&
                  entry.read_status !== 'read',
              ).length,
          ),
        );
        if (serverEntries.length) {
          await refreshUnreadCount();
        }
      }
    },
    [history, refreshUnreadCount, userId],
  );

  const markAllRead = useCallback(async () => {
    if (userId) {
      const hasServerHistory = history.some(entry => entry.server_notification);
      const result = hasServerHistory
        ? await markAllNotificationsRead()
        : {unread_count: 0};
      await markAllReadStored(userId);
      setHistory(current =>
        current.map(entry => ({...entry, read_status: 'read'})),
      );
      setUnreadCount(
        Number.isInteger(result?.unread_count) ? result.unread_count : 0,
      );
    }
  }, [history, userId]);

  // Removes one notification for good, on the server and on this phone.
  const deleteNotification = useCallback(
    async notificationId => {
      if (!userId) {
        return;
      }
      const entry = history.find(
        item => item.notification_id === notificationId,
      );
      let serverUnreadCount = null;
      if (entry?.server_notification) {
        try {
          const result = await deleteServerNotification(notificationId);
          serverUnreadCount = result?.unread_count;
        } catch (error) {
          // 404: already gone, e.g. deleted on another phone.
          if (error?.status !== 404) {
            throw error;
          }
        }
      }
      await removeFromHistory(userId, notificationId);
      if (latest.current.userId !== userId) {
        return;
      }
      setHistory(current =>
        current.filter(item => item.notification_id !== notificationId),
      );
      setUnreadCount(count =>
        Number.isInteger(serverUnreadCount)
          ? serverUnreadCount
          : entry && entry.read_status !== 'read'
          ? Math.max(0, count - 1)
          : count,
      );
    },
    [history, userId],
  );

  const value = useMemo(
    () => ({
      history,
      unreadCount,
      historyLoading,
      historyLoadingMore,
      historyError,
      refreshUnreadCount,
      preferences,
      updatePreferences,
      permission,
      requestPermission,
      refreshPermission,
      markRead,
      markAllRead,
      deleteNotification,
      refreshHistory,
      loadMoreHistory,
      setNotificationsScreenActive,
      refresh: runSync,
    }),
    [
      history,
      unreadCount,
      historyLoading,
      historyLoadingMore,
      historyError,
      refreshUnreadCount,
      preferences,
      updatePreferences,
      permission,
      requestPermission,
      refreshPermission,
      markRead,
      markAllRead,
      deleteNotification,
      refreshHistory,
      loadMoreHistory,
      setNotificationsScreenActive,
      runSync,
    ],
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used inside NotificationProvider.');
  }
  return context;
};

// For headers that show an unread dot; 0 outside the provider (tests).
export const useUnreadNotificationCount = () =>
  useContext(NotificationContext)?.unreadCount || 0;
