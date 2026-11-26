import React from 'react';
import {Text, View} from 'react-native';
import {healthStyles as styles} from './healthStyles';

const HealthTrendChart = ({title, points, suffix = ''}) => {
  const validPoints = (Array.isArray(points) ? points : [])
    .filter(point => Number.isFinite(point.value))
    .slice(-7);
  const maximum = Math.max(1, ...validPoints.map(point => point.value));

  return (
    <View style={styles.chart}>
      <Text style={styles.chartTitle}>{title}</Text>
      {validPoints.length ? (
        <View style={styles.chartBars}>
          {validPoints.map((point, index) => {
            const height = Math.max(4, (point.value / maximum) * 62);
            return (
              <View
                key={`${point.label}-${index}`}
                style={styles.chartColumn}>
                <Text style={styles.chartValue}>
                  {point.displayValue ?? `${point.value}${suffix}`}
                </Text>
                <View style={[styles.chartBar, {height}]} />
                <Text style={styles.chartLabel}>{point.label}</Text>
              </View>
            );
          })}
        </View>
      ) : (
        <Text style={styles.infoText}>Add entries to see a trend.</Text>
      )}
    </View>
  );
};

export default HealthTrendChart;
