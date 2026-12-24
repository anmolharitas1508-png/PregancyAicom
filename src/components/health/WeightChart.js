import React, {useState} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import Svg, {Circle, G, Line, Path, Text as SvgText} from 'react-native-svg';
import {useAppTheme} from '../../state/ThemeContext';
import {chartSeries, chartYAxis} from '../../services/api/weightService';

const HEIGHT = 200;
const PAD = {left: 34, right: 10, top: 10, bottom: 24};
const MAX_WEEK = 42;
const WEEK_TICKS = [0, 10, 20, 30, 40];
const STATUS_TEXT = {
  within: 'Within the usual range',
  below: 'Below the usual range',
  above: 'Above the usual range',
};

const formatDate = iso => {
  const [y, m, d] = (iso || '').split('-').map(Number);
  if (!y || !m || !d) {
    return iso || '';
  }
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
};

// GET /weights/chart drawn as: the expected band (weeks 0–42, only when
// band.available) as a soft area, the user's entries as a 2px line with
// markers. Filled marker = within the usual range, hollow = outside, so the
// status never relies on colour alone. Tap a marker for its details.
const WeightChart = ({chart, unit = 'kg', rangeMessages = {}}) => {
  const {colors} = useAppTheme();
  const [width, setWidth] = useState(0);
  const series = chartSeries(chart, unit);
  const {points, band} = series;
  const axis = chartYAxis(series);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const selected =
    points[selectedIndex == null ? points.length - 1 : selectedIndex] || null;

  const plotW = Math.max(0, width - PAD.left - PAD.right);
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const x = week => PAD.left + (Math.min(week, MAX_WEEK) / MAX_WEEK) * plotW;
  const y = value =>
    PAD.top + ((axis.max - value) / (axis.max - axis.min || 1)) * plotH;

  const bandPath = band.length
    ? [
        ...band.map(
          (item, i) => `${i ? 'L' : 'M'}${x(item.week)},${y(item.upper)}`,
        ),
        ...band
          .slice()
          .reverse()
          .map(item => `L${x(item.week)},${y(item.lower)}`),
        'Z',
      ].join(' ')
    : '';
  const linePath = points
    .map((point, i) => `${i ? 'L' : 'M'}${x(point.week)},${y(point.value)}`)
    .join(' ');

  const latest = points[points.length - 1];
  const summary = latest
    ? `Weight chart: ${points.length} ${
        points.length === 1 ? 'entry' : 'entries'
      }, latest ${latest.value} ${unit} in week ${latest.week}.`
    : 'Weight chart: no entries yet.';

  const statusLine = point =>
    rangeMessages[point.status] || STATUS_TEXT[point.status] || '';

  return (
    <View>
      <View
        accessible
        accessibilityLabel={summary}
        onLayout={event => setWidth(event.nativeEvent.layout.width)}
        style={axis ? styles.plot : styles.plotEmpty}>
        {width > 0 && axis ? (
          <Svg width={width} height={HEIGHT}>
            {axis.ticks.map(tick => (
              <G key={`y${tick}`}>
                <Line
                  x1={PAD.left}
                  x2={width - PAD.right}
                  y1={y(tick)}
                  y2={y(tick)}
                  stroke={colors.border}
                  strokeWidth={1}
                />
                <SvgText
                  x={PAD.left - 6}
                  y={y(tick) + 3}
                  fontSize={9}
                  fill={colors.muted}
                  textAnchor="end">
                  {tick}
                </SvgText>
              </G>
            ))}
            {WEEK_TICKS.map(week => (
              <SvgText
                key={`x${week}`}
                x={x(week)}
                y={HEIGHT - 8}
                fontSize={9}
                fill={colors.muted}
                textAnchor="middle">
                {`Wk ${week}`}
              </SvgText>
            ))}
            {bandPath ? (
              <Path d={bandPath} fill={colors.pink} fillOpacity={0.14} />
            ) : null}
            {points.length > 1 ? (
              <Path
                d={linePath}
                fill="none"
                stroke={colors.pink}
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            ) : null}
            {points.map((point, i) => {
              const outside = point.status && point.status !== 'within';
              const isSelected = point === selected;
              return (
                <G key={`${point.date}-${i}`}>
                  <Circle
                    cx={x(point.week)}
                    cy={y(point.value)}
                    r={isSelected ? 6 : 4.5}
                    fill={outside ? colors.surface : colors.pink}
                    stroke={outside ? colors.pink : colors.surface}
                    strokeWidth={2}
                  />
                  {/* A larger invisible target, easier to tap than the dot. */}
                  <Circle
                    cx={x(point.week)}
                    cy={y(point.value)}
                    r={14}
                    fill="transparent"
                    onPress={() => setSelectedIndex(i)}
                  />
                </G>
              );
            })}
          </Svg>
        ) : null}
      </View>

      {selected ? (
        <Text style={[styles.detail, {color: colors.ink}]}>
          {`Week ${selected.week} · ${formatDate(selected.date)} · ${
            selected.value
          } ${unit}`}
          {statusLine(selected) ? (
            <Text style={{color: colors.muted}}>
              {` — ${statusLine(selected)}`}
            </Text>
          ) : null}
        </Text>
      ) : (
        <Text style={[styles.note, {color: colors.muted}]}>
          Add your weight to see it on the chart.
        </Text>
      )}

      <View style={styles.legend}>
        {points.length ? (
          <>
            <View style={styles.legendItem}>
              <View style={[styles.dot, {backgroundColor: colors.pink}]} />
              <Text style={[styles.note, {color: colors.muted}]}>
                Within range
              </Text>
            </View>
            <View style={styles.legendItem}>
              <View
                style={[
                  styles.dot,
                  styles.hollowDot,
                  {borderColor: colors.pink, backgroundColor: colors.surface},
                ]}
              />
              <Text style={[styles.note, {color: colors.muted}]}>
                Outside range
              </Text>
            </View>
          </>
        ) : null}
        {band.length ? (
          <View style={styles.legendItem}>
            <View style={[styles.swatch, {backgroundColor: colors.palePink}]} />
            <Text style={[styles.note, {color: colors.muted}]}>
              Usual range
            </Text>
          </View>
        ) : null}
      </View>

      <Text style={[styles.note, {color: colors.muted}]}>
        {band.length && chart?.band?.source
          ? `Usual range source: ${chart.band.source}`
          : chart?.band && !chart.band.available
          ? "The usual range isn't available for your profile yet."
          : ''}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  plot: {height: HEIGHT, width: '100%'},
  plotEmpty: {height: 0, width: '100%'},
  detail: {fontSize: 12, fontWeight: '700', marginTop: 6},
  note: {fontSize: 10, lineHeight: 15},
  legend: {flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 6},
  legendItem: {flexDirection: 'row', alignItems: 'center', gap: 5},
  dot: {width: 9, height: 9, borderRadius: 5},
  hollowDot: {borderWidth: 2},
  swatch: {width: 14, height: 9, borderRadius: 2},
});

export default WeightChart;
