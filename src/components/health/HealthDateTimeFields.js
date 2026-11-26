import React from 'react';
import {Text, TextInput, View} from 'react-native';
import CalendarDatePicker from '../CalendarDatePicker';
import {healthStyles as styles} from './healthStyles';

const HealthDateTimeFields = ({
  date,
  setDate,
  time,
  setTime,
  includeTime = true,
}) => (
  <View style={includeTime ? styles.row : undefined}>
    <View style={includeTime ? [styles.column, styles.lastColumn] : undefined}>
      <Text style={styles.label}>Date</Text>
      <CalendarDatePicker
        accessibilityLabel="Entry date"
        maxDate={null}
        onChangeText={setDate}
        style={{marginBottom: 12}}
        value={date}
      />
    </View>
    {includeTime ? (
      <View style={styles.column}>
        <Text style={styles.label}>Time (24-hour)</Text>
        <TextInput
          accessibilityLabel="Entry time"
          keyboardType="numbers-and-punctuation"
          maxLength={5}
          onChangeText={setTime}
          placeholder="HH:MM"
          placeholderTextColor="#817783"
          style={styles.input}
          value={time}
        />
      </View>
    ) : null}
  </View>
);

export default HealthDateTimeFields;
