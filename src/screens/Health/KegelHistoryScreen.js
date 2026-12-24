import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {ChevronLeft, ChevronRight, Trash2} from 'lucide-react-native';
import HealthEmptyState from '../../components/health/HealthEmptyState';
import HealthTrackerLayout from '../../components/health/HealthTrackerLayout';
import {formatTimer} from '../../components/health/KickSessionRow';
import {useHealthStyles} from '../../components/health/healthStyles';
import {deleteKegelSet, getKegelHistory} from '../../services/api/kegelService';
import {parseServerTime} from '../../services/api/kickService';
import {useHealthData} from '../../state/HealthDataContext';
import {useAppTheme} from '../../state/ThemeContext';

const monthKey = date =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

const days = count => `${count} ${count === 1 ? 'day' : 'days'}`;

// Every Kegel set of one month (GET /kegels/history), newest first. Sets
// still waiting on this phone are listed too, marked as such.
const KegelHistoryScreen = ({navigation}) => {
  const styles = useHealthStyles();
  const {colors} = useAppTheme();
  const {healthData, updateHealthData} = useHealthData();
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [history, setHistory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const requestRef = useRef(0);
  const key = monthKey(month);
  const isThisMonth = key === monthKey(new Date());

  const load = useCallback(async () => {
    const request = ++requestRef.current;
    setLoading(true);
    setError(null);
    try {
      const data = await getKegelHistory(key);
      if (request === requestRef.current) {
        setHistory(data);
      }
    } catch (loadError) {
      if (request === requestRef.current) {
        setError(loadError);
      }
    }
    if (request === requestRef.current) {
      setLoading(false);
    }
  }, [key]);

  useEffect(() => {
    setHistory(null);
    load();
    return () => {
      requestRef.current += 1;
    };
  }, [load]);

  const moveMonth = step =>
    setMonth(
      current => new Date(current.getFullYear(), current.getMonth() + step, 1),
    );

  const sets = [
    ...(Array.isArray(healthData.kegelExerciseSessions)
      ? healthData.kegelExerciseSessions
      : []
    )
      .filter(
        session =>
          Number.isFinite(session?.endedAt) &&
          monthKey(new Date(session.endedAt)) === key,
      )
      .map(session => ({
        id: session.id,
        end: session.endedAt,
        seconds: session.durationSeconds,
        repetitions: session.repetitions,
        kind: session.kind || 'full',
        onPhone: true,
      })),
    ...(history?.sets || []).map(set => ({
      id: set.id,
      end: parseServerTime(set.end),
      seconds: (parseServerTime(set.end) - parseServerTime(set.start)) / 1000,
      repetitions: set.repetitions,
      kind: set.kind,
      onPhone: false,
    })),
  ].sort((a, b) => b.end - a.end);

  const removeSet = async set => {
    if (set.onPhone) {
      updateHealthData('kegelExerciseSessions', current =>
        (Array.isArray(current) ? current : []).filter(
          item => item.id !== set.id,
        ),
      );
      return;
    }
    setDeletingId(set.id);
    try {
      await deleteKegelSet(set.id);
      // Reload for the new streaks.
      await load();
    } catch (deleteError) {
      Alert.alert(
        'Could not delete session',
        deleteError?.message || 'Please try again.',
      );
    } finally {
      setDeletingId(null);
    }
  };

  const confirmDelete = set =>
    Alert.alert('Delete this session?', 'This cannot be undone.', [
      {text: 'Cancel', style: 'cancel'},
      {text: 'Delete', style: 'destructive', onPress: () => removeSet(set)},
    ]);

  return (
    <HealthTrackerLayout
      navigation={navigation}
      title="Kegel history"
      subtitle={
        history
          ? `Current streak ${days(history.current_streak)} · Longest ${days(
              history.longest_streak,
            )}`
          : 'Your past sessions, month by month.'
      }>
      <View style={localStyles.monthRow}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Previous month"
          onPress={() => moveMonth(-1)}
          style={localStyles.iconButton}>
          <ChevronLeft size={22} color={colors.ink} />
        </TouchableOpacity>
        <Text style={[localStyles.month, {color: colors.ink}]}>
          {month.toLocaleDateString([], {month: 'long', year: 'numeric'})}
        </Text>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Next month"
          accessibilityState={{disabled: isThisMonth}}
          disabled={isThisMonth}
          onPress={() => moveMonth(1)}
          style={[localStyles.iconButton, isThisMonth && localStyles.disabled]}>
          <ChevronRight size={22} color={colors.ink} />
        </TouchableOpacity>
      </View>

      {error ? (
        <View style={styles.warningCard}>
          <Text style={styles.warningText}>
            {error.message || "Couldn't load your sessions."}
          </Text>
          <TouchableOpacity accessibilityRole="button" onPress={load}>
            <Text style={[localStyles.link, {color: colors.pink}]}>
              Try again
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}
      {loading && !history ? <ActivityIndicator color={colors.pink} /> : null}

      {sets.map(set => (
        <View key={set.id} style={[styles.entry, localStyles.row]}>
          <View style={localStyles.copy}>
            <Text style={styles.entryTitle}>
              {new Date(set.end).toLocaleString([], {
                dateStyle: 'medium',
                timeStyle: 'short',
              })}
            </Text>
            <Text style={styles.entryDetails}>
              {`${set.kind === 'quick' ? 'Quick set' : 'Full set'} · ${
                set.repetitions
              } ${
                set.repetitions === 1 ? 'repetition' : 'repetitions'
              } · ${formatTimer(set.seconds)}`}
            </Text>
            {set.onPhone ? (
              <Text style={styles.entryDetails}>On this phone only</Text>
            ) : null}
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Delete session"
            disabled={deletingId !== null}
            onPress={() => confirmDelete(set)}
            style={localStyles.iconButton}>
            {deletingId === set.id ? (
              <ActivityIndicator color={colors.pink} />
            ) : (
              <Trash2 size={19} color={colors.error} />
            )}
          </TouchableOpacity>
        </View>
      ))}
      {!sets.length && history ? (
        <HealthEmptyState
          title="No sessions this month"
          message="Completed sessions will appear here."
        />
      ) : null}
    </HealthTrackerLayout>
  );
};

const localStyles = StyleSheet.create({
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  month: {fontSize: 16, fontWeight: '800'},
  iconButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {opacity: 0.3},
  row: {flexDirection: 'row', alignItems: 'center'},
  copy: {flex: 1},
  link: {fontSize: 14, fontWeight: '700', marginTop: 8},
});

export default KegelHistoryScreen;
