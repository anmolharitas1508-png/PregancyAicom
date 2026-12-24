import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {Trash2} from 'lucide-react-native';
import {useHealthStyles} from './healthStyles';
import {useAppTheme} from '../../state/ThemeContext';
import {formatDisplayDate} from '../../utils/healthDates';
import {contextLabelsOf, parseServerTime} from '../../services/api/kickService';

export const formatTimer = totalSeconds => {
  const safe = Math.max(0, Math.round(totalSeconds || 0));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const mmss = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(
    2,
    '0',
  )}`;
  return hours ? `${hours}:${mmss}` : mmss;
};

const formatClock = timestamp =>
  new Date(timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

// A session from the server, in the shape the rows use. "What were you
// doing?" answers and notes kept on this phone (by session id) fill in
// context_ids and note when the server has none.
export const toKickSession = (
  session,
  savedContexts = {},
  savedNotes = {},
) => ({
  id: session.id,
  start: parseServerTime(session.start),
  kicks: session.kicks,
  durationSeconds: session.duration_seconds,
  timeToGoalSeconds: session.time_to_goal_seconds ?? null,
  contextIds: session.context_ids?.length
    ? session.context_ids
    : savedContexts[session.id] || [],
  note: session.note || savedNotes[session.id] || null,
});

// `onDelete` (optional) shows a delete button; ask to confirm in it.
const KickSessionRow = ({
  session,
  goal,
  contextOptions,
  onDelete,
  deleting = false,
}) => {
  const styles = useHealthStyles();
  const {colors} = useAppTheme();
  const labels = contextLabelsOf(session.contextIds, contextOptions);
  return (
    <View
      style={[
        styles.entry,
        {backgroundColor: colors.surface, borderColor: colors.border},
      ]}>
      <View style={localStyles.rowBetween}>
        <Text style={styles.entryTitle}>
          {`${session.kicks} ${session.kicks === 1 ? 'movement' : 'movements'}`}
        </Text>
        <Text style={styles.entryDetails}>
          {formatTimer(session.durationSeconds)}
        </Text>
      </View>
      {Number.isFinite(session.start) ? (
        <Text style={styles.entryDetails}>
          {`${formatDisplayDate(new Date(session.start))} · ${formatClock(
            session.start,
          )}`}
        </Text>
      ) : null}
      {Number.isFinite(session.timeToGoalSeconds) ? (
        <Text style={styles.entryDetails}>
          {`${goal} movements in ${formatTimer(session.timeToGoalSeconds)}`}
        </Text>
      ) : null}
      {labels.length ? (
        <Text style={styles.entryDetails}>{labels.join(', ')}</Text>
      ) : null}
      {session.note ? (
        <Text style={styles.entryDetails}>{session.note}</Text>
      ) : null}
      {onDelete ? (
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Delete session"
          disabled={deleting}
          hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}
          onPress={onDelete}
          style={localStyles.delete}>
          {deleting ? (
            <ActivityIndicator color={colors.pink} />
          ) : (
            <Trash2 size={18} color={colors.error} />
          )}
        </TouchableOpacity>
      ) : null}
    </View>
  );
};

const localStyles = StyleSheet.create({
  delete: {alignSelf: 'flex-end'},
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});

export default KickSessionRow;
