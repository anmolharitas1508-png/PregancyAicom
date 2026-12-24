import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { Text, TouchableOpacity, View } from 'react-native';
import { weekStyles } from './pregnancyWeekStyles';
import {useAppTheme} from '../../state/ThemeContext';

const WeekNavigation = ({ week, onSelectWeek, compact = false }) => {
  const {colors} = useAppTheme();
  const previousDisabled = week === 1;
  const nextDisabled = week === 40;

  return (
    <View
      style={[
        weekStyles.navigationRow,
        compact && weekStyles.navigationRowCompact,
      ]}
    >
      <TouchableOpacity
        accessibilityLabel="Previous week"
        accessibilityRole="button"
        accessibilityState={{ disabled: previousDisabled }}
        disabled={previousDisabled}
        onPress={() => onSelectWeek(week - 1)}
        style={[
          weekStyles.navigationButton,
          compact && weekStyles.navigationButtonCompact,
          previousDisabled && weekStyles.navigationButtonDisabled,
        ]}
      >
        <ChevronLeft color={colors.pink} size={20} />
        {compact ? null : (
          <Text style={[weekStyles.navigationText, {color: colors.ink}]}>
            Previous
          </Text>
        )}
      </TouchableOpacity>
      <TouchableOpacity
        accessibilityLabel="Next week"
        accessibilityRole="button"
        accessibilityState={{ disabled: nextDisabled }}
        disabled={nextDisabled}
        onPress={() => onSelectWeek(week + 1)}
        style={[
          weekStyles.navigationButton,
          compact && weekStyles.navigationButtonCompact,
          nextDisabled && weekStyles.navigationButtonDisabled,
        ]}
      >
        {compact ? null : (
          <Text style={[weekStyles.navigationText, {color: colors.ink}]}>
            Next
          </Text>
        )}
        <ChevronRight color={colors.pink} size={20} />
      </TouchableOpacity>
    </View>
  );
};

export default WeekNavigation;
