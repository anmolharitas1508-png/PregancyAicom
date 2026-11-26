import React from 'react';
import { Text, View } from 'react-native';
import { weekStyles } from './pregnancyWeekStyles';

const ProgressBar = ({ week }) => {
  const percentage = Math.round((week / 40) * 100);

  return (
    <View
      accessibilityLabel={`Week ${week} of 40, ${percentage}%`}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 1, max: 40, now: week }}
      style={weekStyles.progressCard}
    >
      <View style={weekStyles.progressHeader}>
        <Text style={weekStyles.progressText}>Week {week} of 40</Text>
        <Text style={weekStyles.progressPercent}>{percentage}%</Text>
      </View>
      <View style={weekStyles.progressTrack}>
        <View style={[weekStyles.progressFill, { width: `${percentage}%` }]} />
      </View>
    </View>
  );
};

export default ProgressBar;
