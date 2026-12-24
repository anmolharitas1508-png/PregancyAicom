import React from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import notifee from '@notifee/react-native';
import {
  Baby,
  BellOff,
  BellRing,
  CalendarDays,
  CheckCheck,
  ChevronLeft,
  Droplets,
  Flower2,
  Footprints,
  Heart,
  Lightbulb,
  NotebookPen,
  Pill,
  ScanLine,
  Settings,
  Sparkles,
  Stethoscope,
  Trash2,
} from 'lucide-react-native';
import {useNotifications} from '../notifications/NotificationProvider';
import {routeFromDeepLink} from '../notifications/notificationPayload';
import {NOTIFICATION_TYPES as T} from '../notifications/notificationPreferences';
import {PERMISSION} from '../notifications/notificationScheduler';
import {useAppTheme} from '../state/ThemeContext';

const DAY_MS = 24 * 60 * 60 * 1000;

const ICONS = {
  [T.weeklyUpdate]: Baby,
  [T.babyDevelopment]: Baby,
  [T.milestone]: Heart,
  [T.trimester]: Flower2,
  [T.countdown]: CalendarDays,
  [T.appointment]: Stethoscope,
  [T.scan]: ScanLine,
  [T.kickCount]: Footprints,
  [T.medication]: Pill,
  [T.dailyTip]: Lightbulb,
  [T.water]: Droplets,
  [T.journal]: NotebookPen,
  [T.personalizedTip]: Lightbulb,
  [T.weeklySummary]: Sparkles,
  [T.postpartum]: Flower2,
};

// "Just now", "3 h ago", "Yesterday", "3 days ago", then "12 Mar".
export const formatWhen = (isoTime, now = new Date()) => {
  const time = new Date(isoTime);
  if (Number.isNaN(time.getTime())) {
    return '';
  }
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  ).getTime();
  const elapsed = now.getTime() - time.getTime();
  if (time.getTime() >= startOfToday) {
    const hours = Math.floor(elapsed / (60 * 60 * 1000));
    return hours < 1 ? 'Just now' : `${hours} h ago`;
  }
  const days = Math.ceil((startOfToday - time.getTime()) / DAY_MS);
  if (days <= 1) {
    return 'Yesterday';
  }
  if (days < 7) {
    return `${days} days ago`;
  }
  return time.toLocaleDateString([], {day: 'numeric', month: 'short'});
};

const NotificationsScreen = ({navigation}) => {
  const {colors} = useAppTheme();
  const {
    history,
    unreadCount,
    historyLoading,
    historyLoadingMore,
    historyError,
    permission,
    requestPermission,
    markRead,
    markAllRead,
    deleteNotification,
    refreshHistory,
    loadMoreHistory,
    setNotificationsScreenActive,
  } = useNotifications();

  React.useEffect(() => {
    const onFocus = () => {
      setNotificationsScreenActive(true);
      refreshHistory();
    };
    const onBlur = () => setNotificationsScreenActive(false);
    const unsubscribeFocus = navigation.addListener?.('focus', onFocus);
    const unsubscribeBlur = navigation.addListener?.('blur', onBlur);
    if (!navigation.addListener || navigation.isFocused?.()) {
      onFocus();
    }
    return () => {
      onBlur();
      unsubscribeFocus?.();
      unsubscribeBlur?.();
    };
  }, [navigation, refreshHistory, setNotificationsScreenActive]);

  const goBack = () => {
    if (navigation.canGoBack?.()) {
      navigation.goBack();
    } else {
      navigation.navigate('Home');
    }
  };

  const openEntry = async entry => {
    try {
      await markRead([entry.notification_id]);
    } catch {
      Alert.alert(
        'Could not update notification',
        'Please try again when you are online.',
      );
    }
    const route = routeFromDeepLink(entry.deep_link);
    if (route) {
      navigation.navigate(route);
    }
  };

  const markEverythingRead = async () => {
    try {
      await markAllRead();
    } catch {
      Alert.alert(
        'Could not update notifications',
        'Please try again when you are online.',
      );
    }
  };

  const confirmDelete = entry =>
    Alert.alert('Delete this notification?', entry.title, [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () =>
          deleteNotification(entry.notification_id).catch(() =>
            Alert.alert(
              'Could not delete notification',
              'Please try again when you are online.',
            ),
          ),
      },
    ]);

  const enableNotifications = async () => {
    try {
      const status = await requestPermission();
      if (status !== PERMISSION.granted) {
        await notifee.openNotificationSettings();
      }
    } catch {
      // The banner stays; the user can try again.
    }
  };

  const renderItem = ({item}) => {
    const Icon = ICONS[item.notification_type] || BellRing;
    const unread = item.read_status !== 'read';
    return (
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={`${unread ? 'Unread. ' : ''}${item.title}. ${item.body}`}
        activeOpacity={0.8}
        onPress={() => openEntry(item)}
        style={[
          styles.card,
          {
            backgroundColor: unread ? colors.palePink : colors.surface,
            borderColor: colors.border,
          },
        ]}>
        <View style={[styles.iconTile, {backgroundColor: colors.iconTile}]}>
          <Icon size={21} color={colors.iconTileInk} />
        </View>
        <View style={styles.cardText}>
          <View style={styles.cardTop}>
            <Text
              style={[
                styles.cardTitle,
                {color: colors.ink},
                !unread && styles.cardTitleRead,
              ]}
              numberOfLines={2}>
              {item.title}
            </Text>
            {unread ? (
              <View style={[styles.unreadDot, {backgroundColor: colors.pink}]} />
            ) : null}
          </View>
          <Text style={[styles.cardBody, {color: colors.muted}]}>
            {item.body}
          </Text>
          <Text style={[styles.when, {color: colors.muted}]}>
            {formatWhen(item.scheduled_at)}
          </Text>
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={`Delete ${item.title}`}
          hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}
          onPress={() => confirmDelete(item)}
          style={styles.deleteButton}>
          <Trash2 size={17} color={colors.muted} />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  const header = (
    <>
      {historyError ? (
        <Text style={[styles.historyError, {color: colors.muted}]}>
          Notifications may be out of date. Please try again when online.
        </Text>
      ) : null}
      {permission && permission !== PERMISSION.granted ? (
        <View
          style={[
            styles.banner,
            {backgroundColor: colors.surface, borderColor: colors.border},
          ]}>
          <BellRing size={20} color={colors.pink} />
          <View style={styles.bannerText}>
            <Text style={[styles.bannerTitle, {color: colors.ink}]}>
              Notifications are off
            </Text>
            <Text style={[styles.bannerBody, {color: colors.muted}]}>
              Allow notifications to get your weekly updates and reminders.
            </Text>
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={enableNotifications}
            style={[styles.bannerButton, {backgroundColor: colors.pink}]}>
            <Text style={styles.bannerButtonText}>Allow</Text>
          </TouchableOpacity>
        </View>
      ) : null}
      {unreadCount ? (
        <TouchableOpacity
          accessibilityRole="button"
          onPress={markEverythingRead}
          style={styles.markAll}>
          <CheckCheck size={16} color={colors.pink} />
          <Text style={[styles.markAllText, {color: colors.pink}]}>
            Mark all as read
          </Text>
        </TouchableOpacity>
      ) : null}
    </>
  );

  const empty = (
    historyLoading ? (
      <ActivityIndicator color={colors.pink} />
    ) : (
      <View style={styles.empty}>
        <View style={[styles.emptyIcon, {backgroundColor: colors.palePink}]}>
          <BellOff size={28} color={colors.pink} />
        </View>
        <Text style={[styles.emptyTitle, {color: colors.ink}]}>
          No notifications yet
        </Text>
        <Text style={[styles.emptyBody, {color: colors.muted}]}>
          Your weekly updates, milestones and reminders will appear here.
        </Text>
      </View>
    )
  );

  return (
    <SafeAreaView
      style={[styles.screen, {backgroundColor: colors.background}]}
      edges={['top', 'left', 'right']}>
      <View style={[styles.header, {borderBottomColor: colors.border}]}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={goBack}
          style={styles.iconButton}>
          <ChevronLeft size={24} color={colors.ink} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, {color: colors.ink}]}>
          Notifications
        </Text>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Notification settings"
          onPress={() => navigation.navigate('NotificationSettings')}
          style={styles.iconButton}>
          <Settings size={21} color={colors.ink} />
        </TouchableOpacity>
      </View>
      <FlatList
        data={history}
        keyExtractor={item => `${item.notification_id}@${item.scheduled_at}`}
        renderItem={renderItem}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        ListFooterComponent={
          historyLoadingMore ? (
            <ActivityIndicator color={colors.pink} style={styles.footer} />
          ) : null
        }
        onEndReached={loadMoreHistory}
        onEndReachedThreshold={0.4}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: {flex: 1},
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  iconButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {fontSize: 18, fontWeight: '700'},
  list: {padding: 16, paddingBottom: 40, flexGrow: 1},
  historyError: {fontSize: 13, marginBottom: 12, textAlign: 'center'},
  footer: {paddingVertical: 16},
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 16,
  },
  bannerText: {flex: 1},
  bannerTitle: {fontSize: 15, fontWeight: '700'},
  bannerBody: {fontSize: 13, marginTop: 2, lineHeight: 18},
  bannerButton: {paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20},
  bannerButtonText: {color: '#FFFFFF', fontWeight: '700', fontSize: 13},
  markAll: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end',
    gap: 6,
    paddingVertical: 6,
    marginBottom: 8,
  },
  markAllText: {fontSize: 13, fontWeight: '700'},
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 12,
  },
  iconTile: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  cardText: {flex: 1},
  deleteButton: {marginLeft: 8, padding: 2},
  cardTop: {flexDirection: 'row', alignItems: 'flex-start', gap: 8},
  cardTitle: {flex: 1, fontSize: 15, fontWeight: '800'},
  cardTitleRead: {fontWeight: '600'},
  unreadDot: {width: 9, height: 9, borderRadius: 5, marginTop: 6},
  cardBody: {fontSize: 13, lineHeight: 19, marginTop: 4},
  when: {fontSize: 12, marginTop: 8},
  empty: {flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32},
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {fontSize: 17, fontWeight: '700'},
  emptyBody: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 6,
  },
});

export default NotificationsScreen;
