import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import HealthTrackerLayout from '../../components/health/HealthTrackerLayout';
import {formatTimer} from '../../components/health/KickSessionRow';
import {useHealthStyles} from '../../components/health/healthStyles';
import {getKickBestTime, getKickToday} from '../../services/api/kickService';
import {useAppTheme} from '../../state/ThemeContext';
import {formatDate, parseDate} from '../../utils/healthDates';

const timeOrDash = seconds =>
  Number.isFinite(seconds) ? formatTimer(seconds) : '–';

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

// Today's Summary (GET /kicks/today) and Best Time (GET /kicks/best-time).
// The two load on their own, so one failing does not hide the other.
const KickInsightsScreen = ({navigation, route}) => {
  const styles = useHealthStyles();
  const {colors} = useAppTheme();
  const goal = route?.params?.goal || 10;
  const [today, setToday] = useState(null);
  const [bestTime, setBestTime] = useState(null);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const mountedRef = useRef(true);

  const load = useCallback(async () => {
    setLoading(true);
    const [todayResult, bestResult] = await Promise.allSettled([
      getKickToday(),
      getKickBestTime(),
    ]);
    if (!mountedRef.current) {
      return;
    }
    if (todayResult.status === 'fulfilled') {
      setToday(todayResult.value);
    }
    if (bestResult.status === 'fulfilled') {
      setBestTime(bestResult.value);
    }
    setFailed(
      todayResult.status === 'rejected' || bestResult.status === 'rejected',
    );
    setLoading(false);
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    load();
    return () => {
      mountedRef.current = false;
    };
  }, [load]);

  const stats = today
    ? [
        {label: 'Movements', value: String(today.total_kicks)},
        {label: 'Total time', value: formatTimer(today.total_seconds)},
        {
          label: `Average to ${goal}`,
          value: timeOrDash(today.average_time_to_goal_seconds),
        },
      ]
    : [];
  const todayKey = formatDate(new Date());

  return (
    <HealthTrackerLayout
      navigation={navigation}
      title="Kick insights"
      subtitle="Today's summary and your best time to count."
      refreshControl={
        <RefreshControl
          refreshing={loading && Boolean(today || bestTime)}
          onRefresh={load}
          tintColor={colors.pink}
          colors={[colors.pink]}
        />
      }>
      {loading && !today && !bestTime ? (
        <ActivityIndicator color={colors.pink} />
      ) : null}
      {failed ? (
        <View style={styles.warningCard}>
          <Text style={styles.warningText}>
            Couldn't load all of your kick insights.
          </Text>
          <TouchableOpacity accessibilityRole="button" onPress={load}>
            <Text style={[localStyles.link, {color: colors.pink}]}>
              Try again
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {today ? (
        <>
          <Text style={styles.sectionTitle}>Today's summary</Text>
          <View style={styles.card}>
            <View style={localStyles.row}>
              {stats.map(stat => (
                <View key={stat.label} style={localStyles.stat}>
                  <Text style={[localStyles.value, {color: colors.pink}]}>
                    {stat.value}
                  </Text>
                  <Text style={[localStyles.label, {color: colors.muted}]}>
                    {stat.label}
                  </Text>
                </View>
              ))}
            </View>
            <Text style={[localStyles.note, {color: colors.muted}]}>
              {`${plural(today.sessions.length, 'session')} today`}
            </Text>
          </View>

          <Text style={styles.sectionTitle}>This pregnancy week</Text>
          <View style={styles.card}>
            {today.week.map(day => {
              const upcoming = day.date > todayKey;
              return (
                <View key={day.date} style={localStyles.listRow}>
                  <Text
                    style={[
                      localStyles.listTitle,
                      {color: upcoming ? colors.muted : colors.ink},
                    ]}>
                    {day.date === todayKey
                      ? 'Today'
                      : parseDate(day.date)?.toLocaleDateString([], {
                          weekday: 'short',
                          day: 'numeric',
                          month: 'short',
                          timeZone: 'UTC',
                        }) || day.date}
                  </Text>
                  <Text style={[localStyles.listValue, {color: colors.muted}]}>
                    {upcoming
                      ? '–'
                      : `${plural(day.kicks, 'movement')} · ${plural(
                          day.sessions,
                          'session',
                        )}`}
                  </Text>
                </View>
              );
            })}
          </View>
        </>
      ) : null}

      {bestTime ? (
        <>
          <Text style={styles.sectionTitle}>Best time</Text>
          <View style={styles.card}>
            {bestTime.slots.map(slot => {
              const best = slot.id === bestTime.best_slot_id;
              return (
                <View key={slot.id} style={localStyles.listRow}>
                  <View style={localStyles.slotCopy}>
                    <Text
                      style={[
                        localStyles.listTitle,
                        {color: best ? colors.pink : colors.ink},
                      ]}>
                      {best ? `${slot.name} · Best` : slot.name}
                    </Text>
                    <Text style={[localStyles.label, {color: colors.muted}]}>
                      {`${slot.hours} · ${plural(slot.sessions, 'session')}`}
                    </Text>
                  </View>
                  <Text style={[localStyles.listValue, {color: colors.muted}]}>
                    {timeOrDash(slot.average_time_to_goal_seconds)}
                  </Text>
                </View>
              );
            })}
            {bestTime.based_on_sessions < bestTime.minimum_sessions ? (
              <Text style={[localStyles.note, {color: colors.muted}]}>
                {`${bestTime.based_on_sessions} of ${bestTime.minimum_sessions} sessions needed to find your best time.`}
              </Text>
            ) : null}
            {bestTime.tip ? (
              <Text style={[localStyles.note, {color: colors.ink}]}>
                {bestTime.tip}
              </Text>
            ) : null}
          </View>
        </>
      ) : null}
    </HealthTrackerLayout>
  );
};

const localStyles = StyleSheet.create({
  row: {flexDirection: 'row'},
  stat: {flex: 1, alignItems: 'center'},
  value: {fontSize: 22, fontWeight: '800'},
  label: {fontSize: 12, marginTop: 4},
  note: {fontSize: 13, lineHeight: 19, marginTop: 12},
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  slotCopy: {flex: 1},
  listTitle: {fontSize: 14, fontWeight: '700'},
  listValue: {fontSize: 13},
  link: {fontSize: 14, fontWeight: '700', marginTop: 8},
});

export default KickInsightsScreen;
