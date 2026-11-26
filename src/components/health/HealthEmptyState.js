import React from 'react';
import {Text, View} from 'react-native';
import {healthStyles as styles} from './healthStyles';

const HealthEmptyState = ({title, message}) => (
  <View style={styles.emptyState}>
    <Text style={styles.emptyTitle}>{title}</Text>
    <Text style={styles.emptyText}>{message}</Text>
  </View>
);

export default HealthEmptyState;
