import React from 'react';
import {Text, TextInput, View} from 'react-native';
import {healthStyles as styles} from './healthStyles';

const HealthInput = ({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = 'default',
  multiline = false,
  style,
  maxLength,
}) => (
  <View style={style}>
    <Text style={styles.label}>{label}</Text>
    <TextInput
      keyboardType={keyboardType}
      maxLength={maxLength}
      multiline={multiline}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor="#817783"
      style={[styles.input, multiline && styles.multiline]}
      textAlignVertical={multiline ? 'top' : 'center'}
      value={value}
    />
  </View>
);

export default HealthInput;
