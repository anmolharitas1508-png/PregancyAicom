import React from 'react';
import {Sparkles} from 'lucide-react-native';
import {Text, TouchableOpacity, View} from 'react-native';
import {colors} from '../../theme/colors';
import {dashboardStyles as styles} from './dashboardStyles';

const DailyTipCard = ({tip, onOpenSource}) => (
  <View style={styles.tipCard}>
    <View style={styles.tipTopRow}>
      <View style={styles.tipIcon}>
        <Sparkles size={18} color={colors.pink} />
      </View>
      <Text style={styles.tipCategory}>{tip.category} · Today</Text>
    </View>
    <Text style={styles.tipText}>{tip.text}</Text>
    <TouchableOpacity
      accessibilityRole="link"
      onPress={() => onOpenSource(tip.sourceUrl)}
      style={{alignSelf: 'flex-start'}}>
      <Text style={styles.tipSource}>Source: {tip.source} ↗</Text>
    </TouchableOpacity>
  </View>
);

export default DailyTipCard;