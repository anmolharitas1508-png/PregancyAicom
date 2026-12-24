import React from 'react';
import {Text, View} from 'react-native';
import {useHealthStyles} from './healthStyles';
import {useAppTheme} from '../../state/ThemeContext';

const HealthTrendChart = ({title, points, suffix = ''}) => {
  const {colors} = useAppTheme();
  const styles = useHealthStyles();
  const validPoints = (Array.isArray(points) ? points : [])
    .filter(point => Number.isFinite(point.value))
    .slice(-7);
  const maximum = Math.max(1, ...validPoints.map(point => point.value));

  return (
    <View
      style={[
        styles.chart,
        {backgroundColor: colors.surface, borderColor: colors.border},
      ]}>
      <Text style={[styles.chartTitle, {color: colors.ink}]}>{title}</Text>
      {validPoints.length ? (
        <View style={styles.chartBars}>
          {validPoints.map((point, index) => {
            const height = Math.max(4, (point.value / maximum) * 62);
            return (
              <View
                key={`${point.label}-${index}`}
                style={styles.chartColumn}>
                <Text style={[styles.chartValue, {color: colors.muted}]}>
                  {point.displayValue ?? `${point.value}${suffix}`}
                </Text>
                <View
                  style={[
                    styles.chartBar,
                    {height, backgroundColor: colors.pink},
                  ]}
                />
                <Text style={[styles.chartLabel, {color: colors.muted}]}>
                  {point.label}
                </Text>
              </View>
            );
          })}
        </View>
      ) : (
        <Text style={[styles.infoText, {color: colors.muted}]}>
          Add entries to see a trend.
        </Text>
      )}
    </View>
  );
};

export default HealthTrendChart;
