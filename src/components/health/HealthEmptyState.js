import React from 'react';
import {Text, View} from 'react-native';
import {healthStyles as styles} from './healthStyles';
import {useAppTheme} from '../../state/ThemeContext';

const HealthEmptyState = ({title, message}) => {
  const {colors} = useAppTheme();
  return (
    <View
      style={[
        styles.emptyState,
        {backgroundColor: colors.surface, borderColor: colors.border},
      ]}>
      <Text style={[styles.emptyTitle, {color: colors.ink}]}>{title}</Text>
      <Text style={[styles.emptyText, {color: colors.muted}]}>{message}</Text>
    </View>
  );
};

export default HealthEmptyState;
