import React from 'react';
import {Pressable, Share, StyleSheet, Text, View} from 'react-native';
import {Share2} from 'lucide-react-native';
import {useHealthData} from '../../state/HealthDataContext';
import {colors} from '../../theme/colors';
import {ALERT_COLORS} from './AlertCard';
import {useAppTheme} from '../../state/ThemeContext';

const ACTION_LABELS = {
  called108: 'Called 108',
  calledDoctor: 'Called doctor',
  alertedFamily: 'Alerted family',
  openedHospital: 'Opened nearest hospital',
  calledHelpline: 'Called Tele-MANAS',
  calledFamily: 'Called family',
  loggedBp: 'Logged BP',
  dismissed: 'Dismissed',
};
const SOURCE_LABELS = {chat: 'AI chat', symptom_log: 'Symptom log', sos: 'SOS button'};  

const formatWhen = iso => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
};

const actionText = event =>
  event.actionTaken ? ACTION_LABELS[event.actionTaken] || event.actionTaken : 'No action recorded';

export const safetyHistoryText = events =>
  [
    'Pregnancy safety alerts (from the Pregnancy AI Companion app)',
    '',
    ...events.map(event =>
      [
        `${formatWhen(event.timestamp)} — ${event.level.toUpperCase()}`,
        event.week ? `  Week ${event.week}` : null,
        `  Symptoms: ${(event.matchedSymptoms || []).join(', ') || '—'}`,
        event.message && event.source !== 'sos' ? `  Reported: "${event.message}"` : null,
        `  Source: ${SOURCE_LABELS[event.source] || event.source}; ${actionText(event)}`,
      ]
        .filter(Boolean)
        .join('\n'),
    ),
  ].join('\n');

const SafetyHistorySection = ({embedded = false}) => {
  const {colors: theme} = useAppTheme();
  const {healthData} = useHealthData();
  const events = healthData.safetyEvents || [];

  return (
    <View
      style={[
        styles.card,
        {backgroundColor: theme.surface, borderColor: theme.border},
        embedded && styles.embeddedCard,
      ]}>
      <View style={styles.header}>
        <Text style={styles.title}>Symptom alert history</Text>
        {events.length ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Share alert history with your doctor"
            hitSlop={8}
            onPress={() => Share.share({message: safetyHistoryText(events)}).catch(() => {})}
            style={styles.share}>
            <Share2 size={16} color={theme.pink} />
            <Text style={[styles.shareText, {color: theme.pink}]}>Share</Text>
          </Pressable>
        ) : null}
      </View>
      {events.length === 0 ? (
        <Text style={[styles.empty, {color: theme.muted}]}>
          No safety alerts so far.
        </Text>
      ) : (
        events.slice(0, 20).map(event => {
          const palette = ALERT_COLORS[event.level === 'amber' ? 'amber' : 'red'];
          return (
            <View
              key={event.id}
              style={[
                styles.row,
                {borderTopColor: theme.border},
              ]}>
              <View style={[styles.badge, {backgroundColor: palette.background, borderColor: palette.border}]}>
                <Text style={[styles.badgeText, {color: palette.text}]}>
                  {event.level === 'amber' ? 'AMBER' : 'RED'}
                </Text>
              </View>
              <View style={styles.rowBody}>
                <Text style={[styles.rowTitle, {color: theme.ink}]}>
                  {(event.matchedSymptoms || []).join(', ') || 'Safety alert'}
                </Text>
                <Text style={[styles.rowMeta, {color: theme.muted}]}>
                  {formatWhen(event.timestamp)}
                  {event.week ? ` · Week ${event.week}` : ''} ·{' '}
                  {SOURCE_LABELS[event.source] || event.source} · {actionText(event)}
                </Text>
              </View>
            </View>
          );
        })
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 20,
    padding: 16,
    marginTop: 16,
  },
  embeddedCard: {
    borderRadius: 14,
    marginTop: 10,
  },
  header: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  title: {color: colors.ink, fontSize: 18, fontWeight: '800'},
  share: {flexDirection: 'row', alignItems: 'center', gap: 4},
  shareText: {color: colors.pink, fontWeight: '700'},
  empty: {color: colors.muted, marginTop: 8},
  row: {
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: 8,
  },
  badge: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  badgeText: {fontSize: 11, fontWeight: '800'},
  rowBody: {flex: 1},
  rowTitle: {color: colors.ink, fontWeight: '700'},
  rowMeta: {color: colors.muted, fontSize: 12, marginTop: 2, lineHeight: 17},
});

export default SafetyHistorySection;
