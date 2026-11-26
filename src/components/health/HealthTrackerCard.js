import React from 'react';
import {Text, TouchableOpacity, View} from 'react-native';
import AppIcon from '../AppIcon';
import {colors} from '../../theme/colors';
import {healthStyles as styles} from './healthStyles';

const HealthTrackerCard = ({
  title,
  value,
  updatedAt,
  icon,
  onPress,
  status,
}) => (
  <TouchableOpacity
    accessibilityRole="button"
    accessibilityLabel={`${title}. ${value}. ${updatedAt}`}
    onPress={onPress}
    style={[styles.entry, {width: '48.5%'}]}>
    <View
      style={{
        width: 36,
        height: 36,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 12,
        backgroundColor: colors.lavender,
        marginBottom: 9,
      }}>
      <AppIcon name={icon} size={19} color={colors.pink} />
    </View>
    <Text style={styles.entryTitle}>{title}</Text>
    <Text style={styles.entryDetails} numberOfLines={2}>
      {value}
    </Text>
    <Text style={styles.entryDetails} numberOfLines={1}>
      {updatedAt}
    </Text>
    {status ? <Text style={styles.entryWarning}>{status}</Text> : null}
    <Text style={[styles.entryActionText, {marginTop: 8}]}>Open tracker →</Text>
  </TouchableOpacity>
);

export default HealthTrackerCard;
