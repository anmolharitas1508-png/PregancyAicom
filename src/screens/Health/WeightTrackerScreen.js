import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {ChevronRight, Plus} from 'lucide-react-native';
import HealthTrackerLayout from '../../components/health/HealthTrackerLayout';
import WeightChart from '../../components/health/WeightChart';
import WeightEntrySheet from '../../components/health/WeightEntrySheet';
import {MetricMeasurementField} from '../../components/MeasurementPicker';
import {useHealthStyles} from '../../components/health/healthStyles';
import {useAppTheme} from '../../state/ThemeContext';
import {useHealthData} from '../../state/HealthDataContext';
import {formatDisplayDate, parseDate} from '../../utils/healthDates';
import {
  getWeightGainKg,
  validateWeightKg,
} from '../../services/health/weightService';
import {
  entryWeightText,
  formatExpectedRange,
  formatWeight,
  getWeightChart,
  getWeightDashboard,
  latestRangeStatus,
  rangeMessageFor,
} from '../../services/api/weightService';

const REFOCUS_RELOAD_GAP_MS = 5000;

// GET /weights/dashboard and GET /weights/chart, side by side, when the
// screen opens and each time the user comes back to it. A second "focus"
// right after a load is skipped, so opening the screen loads once. Each
// part keeps its own error, so one failing does not hide the other.
// `applyDashboard` takes the dashboard returned by a save or delete.
export const useWeightData = navigation => {
  const [dashboard, setDashboard] = useState(null);
  const [chart, setChart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [chartError, setChartError] = useState(null);
  const lastLoadRef = useRef(0);
  const mountedRef = useRef(true);

  const loadChart = useCallback(async () => {
    try {
      const data = await getWeightChart();
      if (mountedRef.current) {
        setChart(data);
        setChartError(null);
      }
    } catch (loadError) {
      if (mountedRef.current) {
        setChartError(loadError);
      }
    }
  }, []);

  const load = useCallback(async () => {
    lastLoadRef.current = Date.now();
    setLoading(true);
    const [dashboardResult, chartResult] = await Promise.allSettled([
      getWeightDashboard(),
      getWeightChart(),
    ]);
    if (!mountedRef.current) {
      return;
    }
    if (dashboardResult.status === 'fulfilled') {
      setDashboard(dashboardResult.value);
      setError(null);
    } else {
      setError(dashboardResult.reason);
    }
    if (chartResult.status === 'fulfilled') {
      setChart(chartResult.value);
      setChartError(null);
    } else {
      setChartError(chartResult.reason);
    }
    if (__DEV__) {
      [
        ['dashboard', dashboardResult],
        ['chart', chartResult],
      ].forEach(([name, result]) => {
        if (result.status === 'rejected') {
          console.log(
            `GET /weights/${name} failed (${result.reason?.status ?? '?'}):`,
            result.reason?.message,
          );
        }
      });
    }
    setLoading(false);
  }, []);

  const applyDashboard = useCallback(
    next => {
      if (next) {
        setDashboard(next);
        setError(null);
      }
      // The chart is not in the save response.
      loadChart();
    },
    [loadChart],
  );

  useEffect(() => {
    mountedRef.current = true;
    load();
    const unsubscribe = navigation?.addListener?.('focus', () => {
      if (Date.now() - lastLoadRef.current > REFOCUS_RELOAD_GAP_MS) {
        load();
      }
    });
    return () => {
      mountedRef.current = false;
      unsubscribe?.();
    };
  }, [load, navigation]);

  return {
    dashboard,
    chart,
    loading,
    error,
    chartError,
    reload: load,
    applyDashboard,
  };
};

const Section = ({title, children}) => {
  const styles = useHealthStyles();
  const {colors} = useAppTheme();
  return (
    <View
      style={[
        styles.card,
        {backgroundColor: colors.surface, borderColor: colors.border},
      ]}>
      {title ? (
        <Text style={[styles.sectionTitle, {color: colors.ink}]}>{title}</Text>
      ) : null}
      {children}
    </View>
  );
};

const RetryBlock = ({message, onRetry}) => {
  const styles = useHealthStyles();
  return (
    <>
      <Text style={styles.infoText}>{message}</Text>
      <TouchableOpacity
        accessibilityRole="button"
        onPress={onRetry}
        style={styles.secondaryButton}>
        <Text style={styles.secondaryButtonText}>Try again</Text>
      </TouchableOpacity>
    </>
  );
};

// The range status as text + a pill. Filled = within, outlined = outside,
// so it never relies on colour alone.
export const RangePill = ({status, message}) => {
  const {colors} = useAppTheme();
  if (!message) {
    return null;
  }
  const within = status === 'within';
  return (
    <View
      accessibilityLabel={message}
      style={[
        weightStyles.rangePill,
        {
          backgroundColor: within ? colors.background : colors.palePink,
          borderColor: within ? colors.green : colors.pink,
        },
      ]}>
      <Text
        style={[
          weightStyles.rangePillText,
          {color: within ? colors.green : colors.pink},
        ]}>
        {message}
      </Text>
    </View>
  );
};

// Top of the weight screen: week, latest weight, this week's expected
// range, today's allowance and the backend's messages (shown as given),
// the latest 3 entries (tap to edit) and "See all".
const WeightDashboardCard = ({
  dashboard,
  loading,
  error,
  onRetry,
  onEditEntry,
  onSeeAll,
}) => {
  const styles = useHealthStyles();
  const {colors} = useAppTheme();

  if (!dashboard) {
    return (
      <Section title="This week">
        {loading ? (
          <ActivityIndicator
            accessibilityLabel="Loading weekly summary"
            color={colors.pink}
          />
        ) : (
          <RetryBlock
            message={error?.message || 'Could not load your weekly summary.'}
            onRetry={onRetry}
          />
        )}
      </Section>
    );
  }

  const unit = dashboard.preferred_unit === 'lb' ? 'lb' : 'kg';
  const rules = dashboard.rules || {};
  const hasWeek = typeof dashboard.week === 'number';
  const name = dashboard.first_name?.trim();
  const status = latestRangeStatus(dashboard);
  const expectedRange = formatExpectedRange(dashboard.expected, unit);
  const latestEntries = (dashboard.latest_entries || []).slice(0, 3);
  const dailyLimit = rules.daily_limit ?? 0;
  const limitReached = dashboard.daily_limit_remaining === 0;

  return (
    <Section title={name ? `Hi ${name}` : 'This week'}>
      <Text style={[styles.label, {color: colors.ink}]}>
        {hasWeek
          ? `Week ${dashboard.week}${
              typeof dashboard.weeks_to_go === 'number'
                ? ` · ${dashboard.weeks_to_go} ${
                    dashboard.weeks_to_go === 1 ? 'week' : 'weeks'
                  } to go`
                : ''
            }`
          : 'Add your pregnancy details to see your week.'}
      </Text>

      <Text style={styles.summaryValue}>
        {formatWeight(dashboard.current_kg, unit) || 'No weight logged yet'}
      </Text>
      {typeof dashboard.change_since_last_kg === 'number' ? (
        <Text style={styles.infoText}>
          {`Change since last entry: ${formatWeight(
            dashboard.change_since_last_kg,
            unit,
            {signed: true},
          )}`}
        </Text>
      ) : null}

      {expectedRange ? (
        <Text style={styles.infoText}>
          {`Usual range for week ${
            dashboard.expected?.week ?? dashboard.week
          }: ${expectedRange}`}
        </Text>
      ) : null}
      <RangePill status={status} message={rangeMessageFor(rules, status)} />

      <Text style={[styles.infoText, weightStyles.gapTop]}>
        {limitReached && rules.limit_message
          ? rules.limit_message
          : `Today: ${dashboard.entries_today ?? 0} of ${dailyLimit} ${
              dailyLimit === 1 ? 'entry' : 'entries'
            }`}
      </Text>
      {rules.frequency_message ? (
        <Text style={styles.infoText}>{rules.frequency_message}</Text>
      ) : null}

      {latestEntries.length ? (
        <View style={weightStyles.gapTop}>
          <View style={weightStyles.rowBetween}>
            <Text style={[styles.label, {color: colors.ink}]}>
              Latest entries
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="See all weight entries"
              hitSlop={10}
              onPress={onSeeAll}
              style={weightStyles.seeAll}>
              <Text style={[weightStyles.seeAllText, {color: colors.pink}]}>
                See all
              </Text>
              <ChevronRight color={colors.pink} size={14} strokeWidth={2.6} />
            </TouchableOpacity>
          </View>
          {latestEntries.map(entry => (
            <TouchableOpacity
              key={entry.id}
              accessibilityRole="button"
              accessibilityLabel={`Edit ${entryWeightText(entry, unit)} on ${
                entry.date
              }`}
              onPress={() => onEditEntry(entry)}
              style={weightStyles.entryRow}>
              <Text style={styles.infoText}>
                {`${formatDisplayDate(parseDate(entry.date))}${
                  typeof entry.week === 'number' ? ` · Week ${entry.week}` : ''
                }`}
              </Text>
              <Text style={[styles.infoText, {color: colors.ink}]}>
                {entryWeightText(entry, unit)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : null}
    </Section>
  );
};

const WeightTrackerScreen = ({navigation}) => {
  const styles = useHealthStyles();
  const {colors} = useAppTheme();
  const {healthData, updateHealthData, hydrated} = useHealthData();
  const weight = useWeightData(navigation);
  const {dashboard} = weight;
  const unit = dashboard?.preferred_unit === 'lb' ? 'lb' : 'kg';
  const [sheet, setSheet] = useState({visible: false, entry: null});
  const [baseline, setBaseline] = useState('');

  useEffect(() => {
    setBaseline(
      healthData.prePregnancyWeightKg == null
        ? ''
        : String(healthData.prePregnancyWeightKg),
    );
  }, [healthData.prePregnancyWeightKg]);

  // Other screens (profile) read the latest weight from health data.
  const currentKg = dashboard?.current_kg;
  useEffect(() => {
    // No entries yet: keep the weight from onboarding.
    if (typeof currentKg === 'number' && healthData.weightKg !== currentKg) {
      updateHealthData('weightKg', currentKg);
    }
    // Only when the backend's latest weight changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dashboard, currentKg]);

  const weightGain = getWeightGainKg(healthData.prePregnancyWeightKg, currentKg);

  const openAdd = () => setSheet({visible: true, entry: null});
  const openEdit = entry => setSheet({visible: true, entry});
  const closeSheet = () => setSheet(current => ({...current, visible: false}));

  const handleSaved = response => {
    weight.applyDashboard(response?.dashboard);
    closeSheet();
  };

  const saveBaseline = () => {
    const result = validateWeightKg(baseline);
    if (!result.valid) {
      Alert.alert('Check the weight', 'Enter a pre-pregnancy weight in kg.');
      return;
    }
    updateHealthData('prePregnancyWeightKg', result.value);
  };

  const openHistory = () =>
    navigation.navigate?.('WeightHistory', {
      unit,
      rules: dashboard?.rules || null,
    });

  return (
    <HealthTrackerLayout
      navigation={navigation}
      title="Weight tracker"
      subtitle="Record your weight and review changes over time."
      headerRight={
        <TouchableOpacity
          accessibilityLabel="Add weight"
          accessibilityRole="button"
          activeOpacity={0.85}
          onPress={openAdd}
          style={styles.headerActionButton}>
          <Plus color="#FFFFFF" size={18} strokeWidth={2.6} />
          <Text style={styles.headerActionText}>Add Weight</Text>
        </TouchableOpacity>
      }>
      <WeightDashboardCard
        dashboard={dashboard}
        loading={weight.loading}
        error={weight.error}
        onRetry={weight.reload}
        onEditEntry={openEdit}
        onSeeAll={openHistory}
      />

      <Section title="Weight by week">
        {weight.chart ? (
          <WeightChart
            chart={weight.chart}
            unit={unit}
            rangeMessages={{
              within: dashboard?.rules?.within_range_message,
              below: dashboard?.rules?.below_range_message,
              above: dashboard?.rules?.above_range_message,
            }}
          />
        ) : weight.loading ? (
          <ActivityIndicator
            accessibilityLabel="Loading weight chart"
            color={colors.pink}
          />
        ) : (
          <RetryBlock
            message={
              weight.chartError?.message || 'Could not load your weight chart.'
            }
            onRetry={weight.reload}
          />
        )}
      </Section>

      <Section title="Pre-pregnancy baseline (optional)">
        {hydrated ? (
          <>
            <MetricMeasurementField
              accessibilityLabel="Pre-pregnancy weight"
              kind="weight"
              onChange={setBaseline}
              value={baseline}
            />
            <TouchableOpacity
              accessibilityRole="button"
              onPress={saveBaseline}
              style={styles.secondaryButton}>
              <Text style={styles.secondaryButtonText}>Save baseline</Text>
            </TouchableOpacity>
            <Text style={styles.infoText}>
              {weightGain == null
                ? 'Add your pre-pregnancy weight to see the change from that baseline.'
                : `Change from your pre-pregnancy weight: ${formatWeight(
                    weightGain,
                    unit,
                    {signed: true},
                  )}`}
            </Text>
          </>
        ) : (
          <ActivityIndicator color={colors.pink} />
        )}
      </Section>

      <Section>
        <Text style={styles.infoText}>
          Healthy weight change during pregnancy varies with pre-pregnancy BMI
          and individual health. The usual range is a guide, not a target;
          follow your clinician’s advice.
        </Text>
      </Section>

      <WeightEntrySheet
        visible={sheet.visible}
        entry={sheet.entry}
        rules={dashboard?.rules}
        onClose={closeSheet}
        onSaved={handleSaved}
      />
    </HealthTrackerLayout>
  );
};

export const weightStyles = StyleSheet.create({
  rangePill: {
    alignSelf: 'flex-start',
    marginTop: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  rangePillText: {fontSize: 11, fontWeight: '700'},
  gapTop: {marginTop: 10},
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  seeAll: {flexDirection: 'row', alignItems: 'center', gap: 2},
  seeAllText: {fontSize: 12, fontWeight: '800'},
  entryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
});

export default WeightTrackerScreen;
