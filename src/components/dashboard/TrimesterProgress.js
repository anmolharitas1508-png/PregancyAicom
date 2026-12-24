// Home screen "Trimester progress" card: one bar in three parts, the finished
// trimesters full, the current one partly filled, with a label under each.
import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {useAppTheme} from '../../state/ThemeContext';

const TOTAL_WEEKS = 40;

export const TRIMESTERS = [
  {name: 'First', short: '1st', start: 1, duration: 13},
  {name: 'Second', short: '2nd', start: 14, duration: 14},
  {name: 'Third', short: '3rd', start: 28, duration: 13},
];

// Share of a trimester that has passed, 0–100.
export const getTrimesterPercent = (trimester, progress) => {
  if (!progress || progress.week < trimester.start) {
    return 0;
  }
  const elapsed = progress.week - trimester.start + (progress.day || 0) / 7;
  return Math.round(Math.min(1, elapsed / trimester.duration) * 100);
};

const TrimesterProgress = ({progress}) => {
  const {colors, isDark} = useAppTheme();
  const currentFill = isDark ? '#F9A8D4' : '#F99AC8';
  const track = isDark ? colors.palePink : '#FFE5F2';
  // Deeper pink in light mode so the small label stays readable.
  const currentText = isDark ? colors.pink : '#C2186F';

  return (
    <View
      style={[
        styles.card,
        {backgroundColor: colors.surface, borderColor: colors.border},
      ]}>
      <View style={styles.header}>
        <Text style={[styles.title, {color: colors.ink}]}>
          Trimester progress
        </Text>
        <Text style={[styles.weekText, {color: colors.muted}]}>
          {progress ? `Week ${progress.week} of ${TOTAL_WEEKS}` : 'Add dates'}
        </Text>
      </View>

      <View style={styles.segments}>
        {TRIMESTERS.map(trimester => {
          const percent = getTrimesterPercent(trimester, progress);
          const isCurrent = progress?.trimester === trimester.name;
          return (
            <View
              key={trimester.name}
              accessibilityRole="progressbar"
              accessibilityLabel={`${trimester.name} trimester ${percent} percent`}
              accessibilityValue={{min: 0, max: 100, now: percent}}
              style={[styles.segment, {backgroundColor: track}]}>
              <View
                style={[
                  styles.fill,
                  {
                    width: `${percent}%`,
                    backgroundColor: isCurrent ? currentFill : colors.pink,
                  },
                ]}
              />
            </View>
          );
        })}
      </View>

      <View style={styles.labels}>
        {TRIMESTERS.map(trimester => {
          const percent = getTrimesterPercent(trimester, progress);
          const isCurrent = progress?.trimester === trimester.name;
          const isDone = !isCurrent && percent === 100;
          const label = isCurrent
            ? `${trimester.short} · now`
            : isDone
            ? `${trimester.short} · done`
            : trimester.short;
          return (
            <Text
              key={trimester.name}
              style={[
                styles.label,
                isCurrent
                  ? [styles.currentLabel, {color: currentText}]
                  : {color: colors.muted},
              ]}>
              {label}
            </Text>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 10,
    marginTop: 6,
    marginBottom: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {fontSize: 14, fontWeight: '700'},
  weekText: {fontSize: 12},
  segments: {
    flexDirection: 'row',
    gap: 4,
    marginTop: 10,
  },
  segment: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 4,
  },
  labels: {
    flexDirection: 'row',
    gap: 4,
    marginTop: 6,
  },
  label: {
    flex: 1,
    fontSize: 11,
    textAlign: 'center',
  },
  currentLabel: {fontWeight: '700'},
});

export default TrimesterProgress;
