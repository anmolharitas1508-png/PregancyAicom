import React from 'react';
import {Text, TextInput, View} from 'react-native';
import DateWheelField from '../DateWheelField';
import {healthStyles as styles} from './healthStyles';
import {useAppTheme} from '../../state/ThemeContext';

const HealthDateTimeFields = ({
  date,
  setDate,
  time,
  setTime,
  includeTime = true,
}) => {
  const {colors, isDark} = useAppTheme();
  return (
  <View style={includeTime ? styles.row : undefined}>
    <View style={includeTime ? [styles.column, styles.lastColumn] : undefined}>
      <Text style={[styles.label, {color: colors.ink}]}>Date</Text>
      <DateWheelField
        variant="general"
        accessibilityLabel="Entry date"
        maxDate={null}
        onChangeText={setDate}
        style={{marginBottom: 12}}
        value={date}
      />
    </View>
    {includeTime ? (
      <View style={styles.column}>
        <Text style={[styles.label, {color: colors.ink}]}>
          Time (24-hour)
        </Text>
        <TextInput
          accessibilityLabel="Entry time"
          keyboardAppearance={isDark ? 'dark' : 'light'}
          keyboardType="numbers-and-punctuation"
          maxLength={5}
          onChangeText={setTime}
          placeholder="HH:MM"
          placeholderTextColor={colors.muted}
          style={[
            styles.input,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              color: colors.ink,
            },
          ]}
          value={time}
        />
      </View>
    ) : null}
  </View>
  );
};

export default HealthDateTimeFields;
