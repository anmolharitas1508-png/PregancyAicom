import React from 'react';
import {Text, TouchableOpacity, View} from 'react-native';
import AppIcon from '../AppIcon';
import {colors} from '../../theme/colors';
import {healthStyles as styles} from '../health/healthStyles';

const MedicalQuickAction = ({title, subtitle, icon, onPress}) => (
  <TouchableOpacity
    accessibilityRole="button"
    accessibilityLabel={`${title}. ${subtitle}`}
    onPress={onPress}
    style={[styles.entry, {width: '48.5%'}]}>
    <View
      style={{
        width: 38,
        height: 38,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 13,
        backgroundColor: colors.lavender,
        marginBottom: 8,
      }}>
      <AppIcon name={icon} size={19} color={colors.pink} />
    </View>
    <Text style={styles.entryTitle}>{title}</Text>
    <Text style={styles.entryDetails}>{subtitle}</Text>
  </TouchableOpacity>
);

export default MedicalQuickAction;
