import React from 'react';
import {ScrollView, Text, View} from 'react-native';
import {dashboardStyles as styles} from './dashboardStyles';

const trimesters = [
  {name: 'First', range: 'Weeks 1–13', start: 1, duration: 13},
  {name: 'Second', range: 'Weeks 14–27', start: 14, duration: 14},
  {name: 'Third', range: 'Weeks 28 to delivery', start: 28, duration: 13},
];

const getTrimesterMetrics = (trimester, progress) => {
  if (!progress) {
    return {percent: 0, completed: 0, remaining: trimester.duration};
  }
  const elapsed =
    progress.week < trimester.start
      ? 0
      : Math.min(
          trimester.duration,
          progress.week - trimester.start + progress.day / 7,
        );
  const percent = Math.round((elapsed / trimester.duration) * 100);

  return {
    percent,
    completed: Math.floor(elapsed),
    remaining: Math.max(0, trimester.duration - Math.ceil(elapsed)),
  };
};

const TrimesterProgress = ({progress}) => (
  <ScrollView
    horizontal
    showsHorizontalScrollIndicator={false}
    contentContainerStyle={styles.trimesterScroller}>
    {trimesters.map(trimester => {
      const metrics = getTrimesterMetrics(trimester, progress);
      const isCurrent = progress?.trimester === trimester.name;
      const isComplete = progress && metrics.percent === 100;

      return (
        <View
          key={trimester.name}
          style={[
            styles.trimesterCard,
            isCurrent && styles.activeTrimesterCard,
          ]}>
          <Text style={styles.trimesterTitle}>
            {trimester.name} trimester
          </Text>
          <Text style={styles.trimesterRange}>{trimester.range}</Text>
          <Text style={styles.trimesterState}>
            {isCurrent ? 'CURRENT TRIMESTER' : isComplete ? 'COMPLETED' : 'UPCOMING'}
          </Text>
          <View
            accessibilityLabel={`${trimester.name} trimester progress ${metrics.percent} percent`}
            accessibilityRole="progressbar"
            style={styles.trimesterBar}>
            <View
              style={[styles.trimesterFill, {width: `${metrics.percent}%`}]}
            />
          </View>
          <Text style={styles.trimesterMetrics}>
            {progress
              ? `${metrics.completed} weeks complete · ${metrics.remaining} remaining`
              : 'Add dates to calculate progress'}
          </Text>
        </View>
      );
    })}
  </ScrollView>
);

export default TrimesterProgress;