import React from 'react';
import {Bell} from 'lucide-react-native';
import {Text, TouchableOpacity, View} from 'react-native';
import {dashboardStyles as styles} from './dashboardStyles';
import {useAppTheme} from '../../state/ThemeContext';
import {useUnreadNotificationCount} from '../../notifications/NotificationProvider';

const getGreeting = date => {
  const hour = date.getHours();
  if (hour < 12) {
    return 'Good Morning' + ' ☀️';
  }
  if (hour < 17) {
    return 'Good Afternoon' + ' 🌤️';
  }
  return 'Good Evening' + ' 🌙';
};

const WelcomeHeader = ({date, displayName, onNotifications}) => {
  const {colors} = useAppTheme();
  const unread = useUnreadNotificationCount();
  const firstName = displayName?.trim().split(/\s+/)[0];
  const dateLabel = new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(date);

  return (
    <View style={styles.welcomeRow}>
      <View style={styles.welcomeCopy}>
        <Text style={[styles.greeting, {color: colors.ink}]}>
          {getGreeting(date)}, {firstName || 'Mom'}!
        </Text>
        <Text style={[styles.currentDate, {color: colors.muted}]}>
          {dateLabel}
        </Text>
      </View>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={
          unread ? `Open notifications, ${unread} unread` : 'Open notifications'
        }
        onPress={onNotifications}
        style={[
          styles.notificationButton,
          {backgroundColor: colors.surface, borderColor: colors.border},
        ]}>
        <Bell size={21} color={colors.pink} />
        {unread ? (
          <View
            style={[
              styles.notificationBadge,
              {backgroundColor: colors.pink, borderColor: colors.surface},
            ]}
          />
        ) : null}
      </TouchableOpacity>
    </View>
  );
};

export default WelcomeHeader;