import React from 'react';
import { Text, View } from 'react-native';
import { weekStyles } from './pregnancyWeekStyles';
import {useAppTheme} from '../../state/ThemeContext';

const ProgressBar = ({ week }) => {
  const {colors} = useAppTheme();
  const percentage = Math.round((week / 40) * 100);

  return (
    <View
      accessibilityLabel={`Week ${week} of 40, ${percentage}%`}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 1, max: 40, now: week }}
      style={[
        weekStyles.progressCard,
        {backgroundColor: colors.surface, borderColor: colors.border},
      ]}
    >
      <View style={weekStyles.progressHeader}>
        <Text style={[weekStyles.progressText, {color: colors.ink}]}>
          Week {week} of 40
        </Text>
        <Text style={[weekStyles.progressPercent, {color: colors.pink}]}>
          {percentage}%
        </Text>
      </View>
      <View
        style={[
          weekStyles.progressTrack,
          {backgroundColor: colors.background},
        ]}>
        <View style={[weekStyles.progressFill, { width: `${percentage}%` }]} />
      </View>
    </View>
  );
};

export default ProgressBar;
