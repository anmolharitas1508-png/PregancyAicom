import React from 'react';
import {Text, View} from 'react-native';
import {useHealthStyles} from './healthStyles';

const HealthSummaryCard = ({title, value}) => {
  const styles = useHealthStyles();
  return (
    <View
      style={[
        styles.entry,
        {
          width: '48.5%',
        },
      ]}>
      <Text style={styles.entryTitle}>{title}</Text>
      <Text style={styles.entryDetails}>{value}</Text>
    </View>
  );
};

export default HealthSummaryCard;
