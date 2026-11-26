import React from 'react';
import {ChevronLeft, ChevronRight} from 'lucide-react-native';
import {Text, TouchableOpacity, View} from 'react-native';
import {colors} from '../../theme/colors';
import {styles} from './babyStyles';

const WeekSelector = ({week, onPrevious, onNext, minWeek = 1, maxWeek = 42}) => (
  <View style={styles.weekSelector}>
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel="Previous pregnancy week"
      accessibilityState={{disabled: week <= minWeek}}
      disabled={week <= minWeek}
      onPress={onPrevious}
      style={[styles.weekArrow, week <= minWeek && styles.disabledControl]}>
      <ChevronLeft size={22} color={colors.ink} />
    </TouchableOpacity>
    <View style={styles.weekLabelContainer}>
      <Text style={styles.weekLabel}>WEEK</Text>
      <Text style={styles.weekNumber}>{week}</Text>
    </View>
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel="Next pregnancy week"
      accessibilityState={{disabled: week >= maxWeek}}
      disabled={week >= maxWeek}
      onPress={onNext}
      style={[styles.weekArrow, week >= maxWeek && styles.disabledControl]}>
      <ChevronRight size={22} color={colors.ink} />
    </TouchableOpacity>
  </View>
);

export default WeekSelector;
