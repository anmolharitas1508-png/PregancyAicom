import React, {useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator, 
  Alert,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Activity,
  ChevronRight,
  CircleHelp,
  Clock,
  Footprints,
  Info,
  Lock,
  Phone,
  Play,
  Square,
  TriangleAlert,
} from 'lucide-react-native';
import HealthTrackerLayout from '../../components/health/HealthTrackerLayout';
import HealthEmptyState from '../../components/health/HealthEmptyState';
import KickSessionRow, {
  formatTimer,
  toKickSession,
} from '../../components/health/KickSessionRow';
import {useHealthStyles} from '../../components/health/healthStyles';
import {useHealthData} from '../../state/HealthDataContext';
import {useAppTheme} from '../../state/ThemeContext';
import {
  MAX_SESSION_KICKS,
  isKickCounterLocked,
  lockedMessageOf,
  newIdempotencyKey,
  parseServerTime,
  saveKickSession,
  useKickDashboard,
} from '../../services/api/kickService';

const kickImage = require('../../assets/images/health/kick-counter.png');

export {formatTimer};
export const KICK_GOAL = 10;
export const RECENT_SESSIONS_SHOWN = 5;
const DEFAULT_WINDOW_MINUTES = 120;

const FALLBACK_CONTEXT_OPTIONS = [
  {id: 'resting', label: 'Resting'},
  {id: 'lying_down', label: 'Lying down'},
  {id: 'sitting', label: 'Sitting'},
  {id: 'walking', label: 'Walking'},
  {id: 'after_meal', label: 'After a meal'},
  {id: 'other', label: 'Other'},
];

const GUIDE_ICONS = {
  clock: Clock,
  'waveform.path.ecg': Activity,
  'phone.fill': Phone,
  'exclamationmark.triangle': TriangleAlert,
  'questionmark.circle': CircleHelp,
  'info.circle': Info,
};
const KickCounterScreen = ({navigation}) => {
  const styles = useHealthStyles();
  const {colors} = useAppTheme();
  const {healthData, updateHealthData} = useHealthData();
  const {dashboard, loading, error, reload} = useKickDashboard(navigation);
  const [startedAt, setStartedAt] = useState(null);
  const [kicks, setKicks] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [pending, setPending] = useState(null); // ended, not saved yet
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const kickTimesRef = useRef([]);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const goal = dashboard?.session_goal || KICK_GOAL;
  const windowMinutes =
    dashboard?.session_window_minutes || DEFAULT_WINDOW_MINUTES;
  const contextOptions = dashboard?.context_options?.length
    ? dashboard.context_options
    : FALLBACK_CONTEXT_OPTIONS;
  const locked = isKickCounterLocked(dashboard);

  const savedContexts = healthData.dailyTasks?.kickContexts || {};
  const savedNotes = healthData.dailyTasks?.kickNotes || {};
  const todayTotals = {
    sessions: dashboard?.today?.sessions || 0,
    kicks: dashboard?.today?.kicks || 0,
    seconds: dashboard?.today?.total_seconds || 0,
  };
  const lastEndTime = parseServerTime(dashboard?.today?.last_session_end);
  const lastSessionEnd = Number.isFinite(lastEndTime)
    ? new Date(lastEndTime).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;
  const sessions = (dashboard?.recent_sessions || [])
    .map(session => toKickSession(session, savedContexts, savedNotes))
    .filter(session => Number.isFinite(session.start))
    .sort((a, b) => b.start - a.start)
    .slice(0, RECENT_SESSIONS_SHOWN);

  const startSession = () => {
    kickTimesRef.current = [];
    setKicks(0);
    setElapsed(0);
    setStartedAt(Date.now());
  };

  const logKick = () => {
    if (kickTimesRef.current.length >= MAX_SESSION_KICKS) {
      return;
    }
    if (!startedAt) {
      startSession();
    }
    kickTimesRef.current.push(Date.now());
    setKicks(kickTimesRef.current.length);
  };

  const submit = async session => {
    setPending(session);
    setSaving(true);
    setSaveError(null);
    try {
      const result = await saveKickSession(session, session.idempotencyKey);
      if (!mountedRef.current) {
        return;
      }
      setPending(null);
      reload();
      navigation.navigate('KickSessionSummary', {
        session: result,
        goal,
        contextOptions,
      });
    } catch (saveFailure) {
      if (mountedRef.current) {
        setSaveError(saveFailure);
      }
    } finally {
      if (mountedRef.current) {
        setSaving(false);
      }
    }
  };

  const endSession = (end = Date.now()) => {
    const start = startedAt;
    const kickTimes = kickTimesRef.current.filter(time => time <= end);
    setStartedAt(null);
    setElapsed(0);
    setKicks(0);
    kickTimesRef.current = [];
    if (!start || !kickTimes.length) {
      return;
    }
    submit({start, end, kickTimes, idempotencyKey: newIdempotencyKey()});
  };

  const confirmEnd = () =>
    Alert.alert(
      'End session?',
      kicks
        ? `${kicks} ${kicks === 1 ? 'movement' : 'movements'} in ${formatTimer(
            elapsed,
          )} will be saved.`
        : 'No movements were counted, so nothing will be saved.',
      [
        {text: 'Keep counting', style: 'cancel'},
        {text: 'End session', onPress: () => endSession()},
      ],
    );

  
  useEffect(() => {
    if (!startedAt) {
      return undefined;
    }
    const tick = () =>
      setElapsed(Math.floor((Date.now() - startedAt) / 1000));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [startedAt]);

  useEffect(() => {
    if (startedAt && elapsed >= windowMinutes * 60) {
      endSession(startedAt + windowMinutes * 60 * 1000);
      Alert.alert(
        'Session ended',
        `Sessions can last up to ${windowMinutes} minutes, so this one was ended at the limit.`,
      );
    }
    
  }, [elapsed]);

  const running = Boolean(startedAt);
  const goalPercent = Math.min(100, Math.round((kicks / goal) * 100));
  const windowText =
    windowMinutes % 60 === 0
      ? `${windowMinutes / 60} ${windowMinutes === 60 ? 'hour' : 'hours'}`
      : `${windowMinutes} minutes`;

  const renderCounter = () => {
    if (pending) {
      return (
        <View
          style={[
            styles.card,
            localStyles.sessionCard,
            {backgroundColor: colors.surface},
          ]}>
          {saving ? (
            <>
              <ActivityIndicator color={colors.pink} />
              <Text style={[localStyles.goalText, {color: colors.muted}]}>
                Saving your session…
              </Text>
            </>
          ) : (
            <>
              <Text style={[localStyles.cardTitle, {color: colors.ink}]}>
                Session not saved
              </Text>
              <Text style={[localStyles.goalText, {color: colors.muted}]}>
                {saveError?.message || 'Something went wrong.'}
              </Text>
              <View style={localStyles.buttonRow}>
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={() => setPending(null)}
                  style={[
                    localStyles.outlineButton,
                    {borderColor: colors.border},
                  ]}>
                  <Text
                    style={[localStyles.outlineText, {color: colors.muted}]}>
                    Discard
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={() => submit(pending)}
                  style={[
                    localStyles.filledButton,
                    {backgroundColor: colors.pink},
                  ]}>
                  <Text style={localStyles.filledText}>Try again</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
      );
    }

    return (
      <View
        style={[
          styles.card,
          localStyles.sessionCard,
          {backgroundColor: colors.surface},
        ]}>
        <Text
          accessibilityLabel={`Session time ${formatTimer(elapsed)}`}
          style={[localStyles.timer, {color: colors.ink}]}>
          {formatTimer(elapsed)}
        </Text>
        <Text style={[localStyles.goalText, {color: colors.muted}]}>
          {running
            ? `${kicks} of ${goal} movements`
            : `Time how long it takes to feel ${goal} movements (up to ${windowText})`}
        </Text>
        <View
          style={[localStyles.goalTrack, {backgroundColor: colors.palePink}]}>
          <View
            style={[
              localStyles.goalFill,
              {width: `${goalPercent}%`, backgroundColor: colors.pink},
            ]}
          />
        </View>

        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Baby moved"
          activeOpacity={0.8}
          onPress={logKick}
          style={[localStyles.kickButton, {backgroundColor: colors.pink}]}>
          <Footprints size={34} color="#FFFFFF" />
          <Text style={localStyles.kickCount}>{kicks}</Text>
          <Text style={localStyles.kickLabel}>Tap when baby moves</Text>
        </TouchableOpacity>

        <TouchableOpacity
          accessibilityRole="button"
          onPress={running ? confirmEnd : startSession}
          style={[
            localStyles.sessionButton,
            {borderColor: colors.pink, backgroundColor: colors.surface},
          ]}>
          {running ? (
            <Square size={16} color={colors.pink} />
          ) : (
            <Play size={16} color={colors.pink} />
          )}
          <Text style={[localStyles.sessionButtonText, {color: colors.pink}]}>
            {running ? 'End session' : 'Start session'}
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <HealthTrackerLayout
      navigation={navigation}
      title="Baby kick counter"
      subtitle="A private record of your baby's movements.">
      <View style={[localStyles.hero, {backgroundColor: colors.palePink}]}>
        <Image
          source={kickImage}
          resizeMode="contain"
          style={localStyles.heroImage}
          accessibilityIgnoresInvertColors
        />
        <View style={localStyles.heroText}>
          <Text style={[localStyles.heroValue, {color: colors.ink}]}>
            {todayTotals.kicks}
          </Text>
          <Text style={[localStyles.heroLabel, {color: colors.muted}]}>
            movements today
          </Text>
          <Text style={[localStyles.heroMeta, {color: colors.muted}]}>
            {`${todayTotals.sessions} ${
              todayTotals.sessions === 1 ? 'session' : 'sessions'
            } · ${formatTimer(todayTotals.seconds)}`}
          </Text>
          {lastSessionEnd ? (
            <Text style={[localStyles.heroMeta, {color: colors.muted}]}>
              {`Last session ended ${lastSessionEnd}`}
            </Text>
          ) : null}
        </View>
      </View>

      {dashboard?.encouragement ? (
        <Text style={[localStyles.encouragement, {color: colors.pink}]}>
          {dashboard.encouragement}
        </Text>
      ) : null}

      {error && !dashboard ? (
        <View style={styles.warningCard}>
          <Text style={styles.warningText}>
            Couldn't load your kick counter. You can still count; check your
            connection and try again.
          </Text>
          <TouchableOpacity accessibilityRole="button" onPress={reload}>
            <Text style={[localStyles.link, {color: colors.pink}]}>
              Try again
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {dashboard?.insight ? (
        <View style={[styles.card, {backgroundColor: colors.surface}]}>
          <Text style={[localStyles.insight, {color: colors.ink}]}>
            {dashboard.insight}
          </Text>
        </View>
      ) : null}

      {loading && !dashboard && !error ? (
        <View style={[styles.card, {backgroundColor: colors.surface}]}>
          <ActivityIndicator color={colors.pink} />
        </View>
      ) : locked ? (
        <View
          style={[
            styles.card,
            localStyles.sessionCard,
            {backgroundColor: colors.surface},
          ]}>
          <View
            style={[localStyles.lockIcon, {backgroundColor: colors.palePink}]}>
            <Lock size={26} color={colors.pink} />
          </View>
          <Text style={[localStyles.cardTitle, {color: colors.ink}]}>
            Kick counting starts later
          </Text>
          <Text style={[localStyles.goalText, {color: colors.muted}]}>
            {lockedMessageOf(dashboard)}
          </Text>
        </View>
      ) : (
        renderCounter()
      )}

      {dashboard && !locked ? (
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => navigation.navigate('KickInsights', {goal})}
          style={[styles.card, localStyles.insightsLink]}>
          <Clock size={20} color={colors.pink} />
          <Text style={[localStyles.insightsText, {color: colors.ink}]}>
            Today's summary and best time
          </Text>
          <ChevronRight size={20} color={colors.muted} />
        </TouchableOpacity>
      ) : null}

      <View style={localStyles.sectionRow}>
        <Text style={[styles.sectionTitle, {color: colors.ink}]}>
          Recent sessions
        </Text>
        {sessions.length ? (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="See all sessions"
            onPress={() =>
              navigation.navigate('KickHistory', {goal, contextOptions})
            }
            hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}>
            <Text style={[localStyles.seeAll, {color: colors.pink}]}>
              See all
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>
      {sessions.length ? (
        sessions.map(session => (
          <KickSessionRow
            key={session.id}
            session={session}
            goal={goal}
            contextOptions={contextOptions}
          />
        ))
      ) : (
        <HealthEmptyState
          title="No sessions yet"
          message="Finished kick-count sessions will appear here."
        />
      )}

      {dashboard?.guide ? (
        <>
          <Text style={[styles.sectionTitle, {color: colors.ink}]}>
            {dashboard.guide.title}
          </Text>
          <View style={[styles.card, {backgroundColor: colors.surface}]}>
            {(dashboard.guide.items || []).map(item => {
              const Icon = GUIDE_ICONS[item.symbol] || Info;
              return (
                <View key={item.title} style={localStyles.guideRow}>
                  <View
                    style={[
                      localStyles.guideIcon,
                      {backgroundColor: colors.palePink},
                    ]}>
                    <Icon size={16} color={colors.pink} />
                  </View>
                  <View style={localStyles.guideText}>
                    <Text style={[localStyles.guideTitle, {color: colors.ink}]}>
                      {item.title}
                    </Text>
                    <Text
                      style={[localStyles.guideBody, {color: colors.muted}]}>
                      {item.text}
                    </Text>
                  </View>
                </View>
              );
            })}
            {dashboard.guide.source ? (
              <Text style={[localStyles.source, {color: colors.muted}]}>
                {`Source: ${dashboard.guide.source}`}
              </Text>
            ) : null}
          </View>
        </>
      ) : null}
      <View style={localStyles.bottomSpace} />
    </HealthTrackerLayout>
  );
};

const button = {
  flex: 1,
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: 46,
  borderRadius: 23,
};

const localStyles = StyleSheet.create({
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 24,
    padding: 12,
    marginBottom: 14,
  },
  heroImage: {width: 120, height: 120},
  heroText: {flex: 1, marginLeft: 8},
  heroValue: {fontSize: 40, fontWeight: '800'},
  heroLabel: {fontSize: 14},
  heroMeta: {fontSize: 12, marginTop: 4},
  encouragement: {
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 14,
  },
  insight: {fontSize: 14, lineHeight: 20},
  insightsLink: {flexDirection: 'row', alignItems: 'center', gap: 10},
  insightsText: {flex: 1, fontSize: 14, fontWeight: '700'},
  link: {fontSize: 14, fontWeight: '700', marginTop: 8},
  seeAll: {fontSize: 14, fontWeight: '700', marginBottom: 10},
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sessionCard: {alignItems: 'center'},
  cardTitle: {fontSize: 17, fontWeight: '800', textAlign: 'center'},
  lockIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  timer: {fontSize: 44, fontWeight: '800', letterSpacing: 1},
  goalText: {fontSize: 13, marginTop: 4, textAlign: 'center'},
  goalTrack: {
    width: '100%',
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    marginTop: 12,
  },
  goalFill: {height: '100%', borderRadius: 4},
  kickButton: {
    width: 170,
    height: 170,
    borderRadius: 85,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 20,
    elevation: 4,
    shadowColor: '#F02D91',
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: {width: 0, height: 6},
  },
  kickCount: {color: '#FFFFFF', fontSize: 36, fontWeight: '800'},
  kickLabel: {color: '#FFFFFF', fontSize: 12, fontWeight: '600'},
  sessionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderRadius: 999,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  sessionButtonText: {fontSize: 15, fontWeight: '700'},
  buttonRow: {flexDirection: 'row', gap: 12, width: '100%', marginTop: 8},
  outlineButton: {...button, borderWidth: 1.5},
  outlineText: {fontSize: 15, fontWeight: '700'},
  filledButton: button,
  filledText: {color: '#FFFFFF', fontSize: 15, fontWeight: '800'},
  guideRow: {flexDirection: 'row', alignItems: 'flex-start', marginBottom: 14},
  guideIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  guideText: {flex: 1},
  guideTitle: {fontSize: 14, fontWeight: '800'},
  guideBody: {fontSize: 13, lineHeight: 19, marginTop: 2},
  source: {fontSize: 11, lineHeight: 16},
  bottomSpace: {height: 24},
});

export default KickCounterScreen;
