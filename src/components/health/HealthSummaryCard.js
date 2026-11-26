import React from 'react';
import {Text, View} from 'react-native';
import {healthStyles as styles} from './healthStyles';

const HealthSummaryCard = ({title, value}) => (
  <View style={[styles.entry, {width: '48.5%'}]}>
    <Text style={styles.entryTitle}>{title}</Text>
    <Text style={styles.entryDetails}>{value}</Text>
  </View>
);

export default HealthSummaryCard;
