import React from 'react';
import {Text, TouchableOpacity, View} from 'react-native';
import AppIcon from '../AppIcon';
import SvgIcon from '../SvgIcon';
import {careIcons} from '../../assets/icons/careIcons';
import {dashboardStyles as styles} from './dashboardStyles';
import {useAppTheme} from '../../state/ThemeContext';

export const pregnancyQuickActions = [
  // {
  //   id: 'baby',
  //   title: 'Baby development',
  //   subtitle: 'Explore this week',
  //   icon: 'baby',
  // },
  // {
  //   id: 'assistant',
  //   title: 'AI pregnancy assistant',
  //   subtitle: 'Ask a pregnancy question',
  //   icon: 'insight',
  // },
  // {
  //   id: 'symptoms',
  //   title: 'Track symptoms',
  //   subtitle: 'Save a daily check-in',
  //   icon: 'notes',
  // },
  {
    id: 'kicks',
    title: 'Baby kick counter',
    subtitle: 'Open your movement log',
    icon: 'activity',
    svgIcon: careIcons.kickCounter,
  },
  // {
  //   id: 'weight',
  //   title: 'Weight tracker',
  //   subtitle: 'Record a measurement',
  //   icon: 'heartPulse',
  // },
  {
    id: 'appointments',
    title: 'Doctor appointments',
    subtitle: 'Review prenatal visits',
    icon: 'appointment',
    svgIcon: careIcons.appointments,
  },
  {
    id: 'journal',
    title: 'Pregnancy journal',
    subtitle: 'Save a personal note',
    icon: 'book',
    svgIcon: careIcons.journal,
  },
  {
    id: 'nutrition',
    title: 'Nutrition guide',
    subtitle: 'Ask the assistant',
    icon: 'tools',
    svgIcon: careIcons.nutrition,
  },
  {
    id: 'medical',
    title: 'Medical records',
    subtitle: 'Appointments and reports',
    icon: 'doctor',
    svgIcon: careIcons.medicalRecords,
  },
];

const QuickActionGrid = ({onPress, actions = pregnancyQuickActions}) => {
  const {colors} = useAppTheme();
  return (
  <View style={styles.quickGrid}>
    {actions.map(action => (
      <TouchableOpacity
        key={action.id}
        accessibilityRole="button"
        accessibilityLabel={`${action.title}. ${action.subtitle}`}
        onPress={() => onPress(action.id)}
        style={[styles.quickCard, {backgroundColor: colors.surface}]}>
        <View style={[styles.quickIcon, {backgroundColor: colors.iconTile}]}>
          {action.svgIcon ? (
            <SvgIcon xml={action.svgIcon} size={28} />
          ) : (
            <AppIcon name={action.icon} size={20} color={colors.iconTileInk} />
          )}
        </View>
        <Text style={[styles.quickTitle, {color: colors.ink}]}>
          {action.title}
        </Text>
        <Text style={[styles.quickSubtitle, {color: colors.muted}]}>
          {action.subtitle}
        </Text>
      </TouchableOpacity>
    ))}
  </View>
  );
};

export default QuickActionGrid;