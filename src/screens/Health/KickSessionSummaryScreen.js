import React, {useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {SafeAreaView, useSafeAreaInsets} from 'react-native-safe-area-context';
import {useKeyboardOverlap} from '../../components/health/HealthBottomSheet';
import {useHealthData} from '../../state/HealthDataContext';
import {useAppTheme} from '../../state/ThemeContext';
import {
  deleteKickSession,
  KICK_NOTE_MAX_LENGTH,
  parseServerTime,
  updateKickSession,
  withoutKickSession,
} from '../../services/api/kickService';

const illustration = require('../../assets/images/health/session-saved.png');

// Light theme stat tints (dark theme uses the surface colour).
const TINTS = {
  kicks: '#FADCE8',
  duration: '#E6DFF8',
  goal: '#FFE4D6',
  time: '#D9F2E6',
};

// "45 sec", "1 min", "1 h 5 min".
export const formatDuration = totalSeconds => {
  const seconds = Math.max(0, Math.round(totalSeconds || 0));
  if (seconds < 60) {
    return `${seconds} sec`;
  }
  const minutes = Math.round(seconds / 60);
  const hours = Math.floor(minutes / 60);
  return hours
    ? `${hours} h${minutes % 60 ? ` ${minutes % 60} min` : ''}`
    : `${minutes} min`;
};

const formatTime = timestamp =>
  Number.isFinite(timestamp)
    ? new Date(timestamp).toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
      })
    : '–';

// Shown after a kick-count session is saved (POST /kicks/sessions): the
// session's numbers, then "What were you doing?" and a note, both optional.
// Those two are saved when the user leaves the screen (Done or back): with
// PATCH /kicks/sessions/{id}, and on this phone by session id, which is what
// the lists show if the server could not be reached.
const KickSessionSummaryScreen = ({navigation, route}) => {
  const {colors, isDark} = useAppTheme();
  const {updateHealthData} = useHealthData();
  const insets = useSafeAreaInsets();
  const keyboardOverlap = useKeyboardOverlap(insets.bottom);
  const scrollRef = useRef(null);
  const session = route?.params?.session || {};
  const goal = route?.params?.goal || 10;
  const contextOptions = route?.params?.contextOptions || [];
  const [contextIds, setContextIds] = useState([]);
  const [note, setNote] = useState('');
  const [deleting, setDeleting] = useState(false);
  const deletedRef = useRef(false);
  const latest = useRef({contextIds, note});
  latest.current = {contextIds, note};

  // Save the answers once, whichever way the screen is left.
  useEffect(
    () => () => {
      const {contextIds: ids, note: text} = latest.current;
      const trimmed = text.trim();
      if (deletedRef.current || !session.id || (!ids.length && !trimmed)) {
        return;
      }
      updateKickSession(session.id, {
        ...(ids.length ? {contextIds: ids} : {}),
        ...(trimmed ? {note: trimmed} : {}),
      }).catch(error => {
        if (__DEV__) {
          console.log(
            `PATCH /kicks/sessions failed (${error?.status ?? '?'}); kept on this phone.`,
          );
        }
      });
      updateHealthData('dailyTasks', current => ({
        ...current,
        ...(ids.length
          ? {
              kickContexts: {
                ...(current?.kickContexts || {}),
                [session.id]: ids,
              },
            }
          : {}),
        ...(trimmed
          ? {kickNotes: {...(current?.kickNotes || {}), [session.id]: trimmed}}
          : {}),
      }));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const toggleContext = id =>
    setContextIds(current =>
      current.includes(id)
        ? current.filter(item => item !== id)
        : [...current, id],
    );

  const removeSession = async () => {
    setDeleting(true);
    try {
      await deleteKickSession(session.id);
      deletedRef.current = true;
      updateHealthData('dailyTasks', current =>
        withoutKickSession(current, session.id),
      );
      navigation.goBack();
    } catch (error) {
      setDeleting(false);
      Alert.alert(
        'Could not delete session',
        error?.message || 'Please try again.',
      );
    }
  };

  const confirmDelete = () =>
    Alert.alert('Delete this session?', 'This cannot be undone.', [
      {text: 'Cancel', style: 'cancel'},
      {text: 'Delete', style: 'destructive', onPress: removeSession},
    ]);

  const start = parseServerTime(session.start);
  const end = parseServerTime(session.end);
  const stats = [
    {id: 'kicks', label: 'KICKS', value: String(session.kicks ?? 0)},
    {
      id: 'duration',
      label: 'DURATION',
      value: formatDuration(session.duration_seconds),
    },
    {
      id: 'goal',
      label: `TIME TO ${goal}`,
      value: Number.isFinite(session.time_to_goal_seconds)
        ? formatDuration(session.time_to_goal_seconds)
        : 'Not reached',
    },
    {
      id: 'time',
      label: 'TIME',
      value: `${formatTime(start)} – ${formatTime(end)}`,
    },
  ];

  return (
    <SafeAreaView
      style={[styles.screen, {backgroundColor: colors.background}]}
      edges={['top', 'left', 'right']}>
      <Text style={[styles.header, {color: colors.ink}]}>Session Summary</Text>
      <ScrollView
        ref={scrollRef}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          {paddingBottom: 24 + insets.bottom + keyboardOverlap},
        ]}>
        <Image
          source={illustration}
          resizeMode="contain"
          style={styles.illustration}
          accessibilityIgnoresInvertColors
        />
        <Text style={[styles.title, {color: colors.ink}]}>Session saved</Text>
        <Text style={[styles.subtitle, {color: colors.muted}]}>
          Thank you for taking the time to count.
        </Text>

        <View style={styles.grid}>
          {stats.map(stat => (
            <View
              key={stat.id}
              accessibilityLabel={`${stat.label}: ${stat.value}`}
              style={[
                styles.stat,
                {
                  backgroundColor: isDark ? colors.surface : TINTS[stat.id],
                  borderColor: isDark ? colors.border : 'transparent',
                },
              ]}>
              <Text style={[styles.statLabel, {color: colors.muted}]}>
                {stat.label}
              </Text>
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                style={[
                  styles.statValue,
                  stat.id === 'time' && styles.statValueSmall,
                  {color: colors.ink},
                ]}>
                {stat.value}
              </Text>
            </View>
          ))}
        </View>

        {contextOptions.length ? (
          <>
            <Text style={[styles.sectionTitle, {color: colors.ink}]}>
              What were you doing? (optional)
            </Text>
            <View style={styles.chips}>
              {contextOptions.map(option => {
                const selected = contextIds.includes(option.id);
                return (
                  <TouchableOpacity
                    key={option.id}
                    accessibilityRole="checkbox"
                    accessibilityState={{checked: selected}}
                    onPress={() => toggleContext(option.id)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: selected
                          ? colors.palePink
                          : colors.surface,
                        borderColor: selected ? colors.pink : colors.border,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.chipText,
                        {color: selected ? colors.pink : colors.ink},
                        selected && styles.chipTextSelected,
                      ]}>
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </>
        ) : null}

        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder="Note (optional)"
          placeholderTextColor={colors.muted}
          multiline
          maxLength={KICK_NOTE_MAX_LENGTH}
          textAlignVertical="top"
          accessibilityLabel="Note (optional)"
          onFocus={() =>
            setTimeout(() => scrollRef.current?.scrollToEnd?.(), 300)
          }
          style={[
            styles.note,
            {
              color: colors.ink,
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        />

        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => navigation.goBack()}
          style={[styles.done, {backgroundColor: colors.pink}]}>
          <Text style={styles.doneText}>Done</Text>
        </TouchableOpacity>
        {session.id ? (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Delete session"
            disabled={deleting}
            onPress={confirmDelete}
            style={styles.delete}>
            {deleting ? (
              <ActivityIndicator color={colors.pink} />
            ) : (
              <Text style={[styles.deleteText, {color: colors.error}]}>
                Delete session
              </Text>
            )}
          </TouchableOpacity>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: {flex: 1},
  header: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    paddingVertical: 14,
  },
  content: {paddingHorizontal: 20},
  illustration: {
    width: 170,
    height: 210,
    alignSelf: 'center',
    marginTop: 8,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 16,
  },
  subtitle: {fontSize: 15, textAlign: 'center', marginTop: 8},
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
    marginTop: 24,
  },
  stat: {
    width: '48%',
    borderRadius: 22,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  statLabel: {fontSize: 12, fontWeight: '600', letterSpacing: 0.5},
  statValue: {fontSize: 24, fontWeight: '800', marginTop: 8},
  statValueSmall: {fontSize: 16, marginTop: 12},
  sectionTitle: {fontSize: 17, fontWeight: '800', marginTop: 28},
  chips: {flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12},
  chip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  chipText: {fontSize: 14},
  chipTextSelected: {fontWeight: '700'},
  note: {
    minHeight: 110,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 14,
    fontSize: 15,
    marginTop: 20,
  },
  done: {
    minHeight: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
  },
  doneText: {color: '#FFFFFF', fontSize: 16, fontWeight: '800'},
  delete: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  deleteText: {fontSize: 14, fontWeight: '700'},
});

export default KickSessionSummaryScreen;
