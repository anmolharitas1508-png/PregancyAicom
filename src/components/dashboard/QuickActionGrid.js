import React from 'react';
import {Text, TouchableOpacity, View} from 'react-native';
import AppIcon from '../AppIcon';
import {colors} from '../../theme/colors';
import {dashboardStyles as styles} from './dashboardStyles';

export const pregnancyQuickActions = [
  {
    id: 'baby',
    title: 'Baby development',
    subtitle: 'Explore this week',
    icon: 'baby',
  },
  {
    id: 'assistant',
    title: 'AI pregnancy assistant',
    subtitle: 'Ask a pregnancy question',
    icon: 'insight',
  },
  {
    id: 'symptoms',
    title: 'Track symptoms',
    subtitle: 'Save a daily check-in',
    icon: 'notes',
  },
  {
    id: 'kicks',
    title: 'Baby kick counter',
    subtitle: 'Open your movement log',
    icon: 'activity',
  },
  {
    id: 'weight',
    title: 'Weight tracker',
    subtitle: 'Record a measurement',
    icon: 'heartPulse',
  },
  {
    id: 'appointments',
    title: 'Doctor appointments',
    subtitle: 'Review prenatal visits',
    icon: 'appointment',
  },
  {
    id: 'journal',
    title: 'Pregnancy journal',
    subtitle: 'Save a personal note',
    icon: 'book',
  },
  {
    id: 'nutrition',
    title: 'Nutrition guide',
    subtitle: 'Ask the assistant',
    icon: 'tools',
  },
  {
    id: 'medical',
    title: 'Medical records',
    subtitle: 'Appointments and reports',
    icon: 'doctor',
  },
];

const QuickActionGrid = ({onPress}) => (
  <View style={styles.quickGrid}>
    {pregnancyQuickActions.map(action => (
      <TouchableOpacity
        key={action.id}
        accessibilityRole="button"
        accessibilityLabel={`${action.title}. ${action.subtitle}`}
        onPress={() => onPress(action.id)}
        style={styles.quickCard}>
        <View style={styles.quickIcon}>
          <AppIcon name={action.icon} size={20} color={colors.pink} />
        </View>
        <Text style={styles.quickTitle}>{action.title}</Text>
        <Text style={styles.quickSubtitle}>{action.subtitle}</Text>
      </TouchableOpacity>
    ))}
  </View>
);

export default QuickActionGrid;