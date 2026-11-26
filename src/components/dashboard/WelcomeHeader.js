import React from 'react';
import {Bell} from 'lucide-react-native';
import {Text, TouchableOpacity, View} from 'react-native';
import {colors} from '../../theme/colors';
import {dashboardStyles as styles} from './dashboardStyles';

const getGreeting = date => {
  const hour = date.getHours();
  if (hour < 12) {
    return 'Good Morning';
  }
  if (hour < 17) {
    return 'Good Afternoon';
  }
  return 'Good Evening';
};

const WelcomeHeader = ({date, displayName, onNotifications}) => {
  const firstName = displayName?.trim().split(/\s+/)[0];
  const dateLabel = new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(date);

  return (
    <View style={styles.welcomeRow}>
      <View style={styles.welcomeCopy}>
        <Text style={styles.greeting}>
          {getGreeting(date)}, {firstName || 'Mom'}!
        </Text>
        <Text style={styles.currentDate}>{dateLabel}</Text>
      </View>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Open pregnancy reminders"
        onPress={onNotifications}
        style={styles.notificationButton}>
        <Bell size={21} color={colors.pink} />
      </TouchableOpacity>
    </View>
  );
};

export default WelcomeHeader;