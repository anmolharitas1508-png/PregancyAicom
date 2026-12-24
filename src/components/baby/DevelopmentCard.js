import React from 'react';
import {Text, View} from 'react-native';
import {styles} from './babyStyles';

const DevelopmentCard = ({title, detail, noteIfMissing}) => (
  <View style={styles.developmentCard}>
    <Text style={styles.developmentTitle}>{title}</Text>
    <Text style={styles.bodyText}>
      {detail ||
        noteIfMissing ||
        'The cited clinical guide does not describe a separate milestone for this week.'}
    </Text>
  </View>
);

export default DevelopmentCard;
 