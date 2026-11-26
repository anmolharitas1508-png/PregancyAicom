import React from 'react';
import {CalendarDays} from 'lucide-react-native';
import {Text, TouchableOpacity, View} from 'react-native';
import {colors} from '../../theme/colors';
import {formatDisplayDate} from '../../utils/healthDates';
import {dashboardStyles as styles} from './dashboardStyles';

const DueDateCard = ({dueDate, daysUntilDue, onSetDate}) => {
  const countdown =
    daysUntilDue == null
      ? 'Add a date to start your countdown'
      : daysUntilDue >= 0
      ? `${daysUntilDue} days remaining`
      : `${Math.abs(daysUntilDue)} days past your estimated due date`;

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={
        dueDate
          ? `Estimated due date ${formatDisplayDate(dueDate)}, ${countdown}`
          : 'Set estimated due date'
      }
      onPress={onSetDate}
      style={styles.dueDateCard}>
      <View style={styles.dueDateIcon}>
        <CalendarDays size={22} color={colors.pink} />
      </View>
      <View style={styles.dueDateCopy}>
        <Text style={styles.dueDateLabel}>ESTIMATED DUE DATE</Text>
        <Text style={styles.dueDateValue}>
          {dueDate ? formatDisplayDate(dueDate) : 'Set your pregnancy date'}
        </Text>
        <Text style={styles.dueDateCountdown}>{countdown}</Text>
      </View>
    </TouchableOpacity>
  );
};

export default DueDateCard;