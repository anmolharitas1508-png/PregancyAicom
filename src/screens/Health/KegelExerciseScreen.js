import React, {useState} from 'react';
import {
  Alert,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  CircleCheckBig,
  Clock,
  
  Info,
  Play,
} from 'lucide-react-native';
import HealthEmptyState from '../../components/health/HealthEmptyState';
import HealthTrackerLayout from '../../components/health/HealthTrackerLayout';
import {formatTimer} from '../../components/health/KickSessionRow';
import {useHealthStyles} from '../../components/health/healthStyles';
import {useHealthData} from '../../state/HealthDataContext';
import {useAppTheme} from '../../state/ThemeContext';
import {calculatePregnancyProgress} from '../../utils/pregnancyCalculator';

const guidance = [
  {
    title: '1. Get comfortable',
    body: 'Choose a relaxed position and keep breathing normally. Let your stomach, thighs, and buttocks stay loose.',
  },
  {
    title: '2. Gently engage',
    body: 'If your healthcare provider has confirmed these exercises are suitable, gently tighten and lift the pelvic floor muscles, as if holding in gas.',
  },
  {
    title: '3. Release fully',
    body: 'Relax the muscles completely between repetitions. Follow your healthcare provider’s advice for how often and how long to practise.',
  },
];

const INTENSITY_METRICS = [
  {value: '3s', label: 'Hold'},
  {value: '3s', label: 'Rest'},
  {value: '10', label: 'Reps'},
  {value: '3×', label: 'A day'},
];

const WEEKLY_SESSION_GOAL = 21;

const localDayKey = date =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    '0',
  )}-${String(date.getDate()).padStart(2, '0')}`;

const KegelExerciseScreen = ({navigation}) => {
  const styles = useHealthStyles();
  const {colors} = useAppTheme();
  const {healthData} = useHealthData();
  const [showAllSessions, setShowAllSessions] = useState(false);

  const savedSessions = Array.isArray(healthData.kegelExerciseSessions)
    ? healthData.kegelExerciseSessions
        .filter(
          session =>
            session &&
            typeof session.id === 'string' &&
            Number.isFinite(session.endedAt) &&
            Number.isFinite(session.durationSeconds) &&
            Number.isFinite(session.repetitions),
        )
        .sort((a, b) => b.endedAt - a.endedAt)
    : [];
  const now = new Date();
  const todayKey = localDayKey(now);
  const weekStart = new Date(now);
  weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
  weekStart.setHours(0, 0, 0, 0);
  const thisWeekSessions = savedSessions.filter(
    session => session.endedAt >= weekStart.getTime(),
  );
  const sessionDays = new Set(
    savedSessions.map(session => localDayKey(new Date(session.endedAt))),
  );
  const streakCursor = new Date(now);
  if (!sessionDays.has(todayKey)) {
    streakCursor.setDate(streakCursor.getDate() - 1);
  }
  let dayStreak = 0;
  while (
    dayStreak < sessionDays.size &&
    sessionDays.has(localDayKey(streakCursor))
  ) {
    dayStreak += 1;
    streakCursor.setDate(streakCursor.getDate() - 1);
  }
  const pregnancyProgress = calculatePregnancyProgress(healthData);
  const trimesterNumber = pregnancyProgress
    ? pregnancyProgress.week <= 13
      ? 1
      : pregnancyProgress.week <= 27
      ? 2
      : 3
    : null;
  const sessionsToShow = showAllSessions
    ? savedSessions
    : savedSessions.slice(0, 5);
  const weekDays = Array.from({length: 7}, (_, index) => {
    const date = new Date(weekStart);
    date.setDate(date.getDate() + index);
    const key = localDayKey(date);
    return {
      label: ['M', 'T', 'W', 'T', 'F', 'S', 'S'][index],
      count: savedSessions.filter(
        session => localDayKey(new Date(session.endedAt)) === key,
      ).length,
    };
  });
  const startSession = targetRepetitions =>
    navigation.navigate('KegelSession', {targetRepetitions});
  const showExerciseInfo = () =>
    Alert.alert(
      'Kegel exercise guidance',
      'The intensity shown is an example, not a medical prescription. Ask your healthcare provider what hold time, rest time, and frequency are right for you. Stop if you feel pain or discomfort.',
    );
  const quickActions = [
    {
      title: 'Quick set',
      subtitle: '5 reps, about a minute',
      image: require('../../assets/images/health/kegel-quick-set.png'),
      onPress: () => startSession(5),
    },
    {
      title: 'Reminders',
      subtitle: 'Set a daily practice alert',
      image: require('../../assets/images/health/kegel-reminder.png'),
      onPress: () => navigation.navigate('Reminders'),
    },
    {
      title: 'History',
      subtitle: showAllSessions ? 'Hide session history' : 'Your past sessions',
      Icon: Clock,
      onPress: () => setShowAllSessions(value => !value),
    },
    {
      title: 'How to do it',
      subtitle: 'Find the right muscles',
      image: require('../../assets/images/health/kegel-how-to.png'),
      onPress: showExerciseInfo,
    },
  ];

  return (
    <HealthTrackerLayout
      navigation={navigation}
      title="Kegel Exercises"
      subtitle="Strengthen your pelvic floor"
      centeredHeader
      headerRight={
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Kegel exercise information"
          onPress={showExerciseInfo}
          style={[
            localStyles.infoButton,
            {backgroundColor: colors.surface, borderColor: colors.border},
          ]}>
          <Info size={20} color={colors.ink} />
        </TouchableOpacity>
      }>
      <View style={[localStyles.pregnancyCard, {backgroundColor: '#FFE5D8'}]}>
        <View style={localStyles.pregnancyCopy}>
          <Text style={[localStyles.trimester, {color: colors.ink}]}>
            {pregnancyProgress
              ? `Trimester ${trimesterNumber}`
              : 'Your wellbeing'}
          </Text>
          <Text style={[localStyles.week, {color: colors.pink}]}>
            {pregnancyProgress
              ? `Week ${pregnancyProgress.week}`
              : 'Pelvic floor care'}
          </Text>
          <Text style={[localStyles.pregnancyNote, {color: colors.muted}]}>
            Gentle, consistent practice can support pelvic floor awareness.
          </Text>
        </View>
        <View style={localStyles.pregnancyArt}>
          <Image
            source={require('../../assets/images/health/kegel-exercise.png')}
            resizeMode="contain"
            style={localStyles.pregnancyImage}
            accessibilityLabel="Pregnant woman illustration"
          />
          <View style={[localStyles.timerBadge, {backgroundColor: '#F7D8E4'}]}>
            <Clock size={12} color={colors.pink} />
            <Text style={[localStyles.timerBadgeText, {color: colors.pink}]}>
              3s
            </Text>
          </View>
        </View>
      </View>

      <View style={localStyles.statsRow}>
        <View style={[localStyles.statCard, {backgroundColor: '#F9DDE8'}]}>
          <View style={localStyles.statLabelRow}>
            <Image
              source={require('../../assets/images/health/kegel-streak.png')}
              resizeMode="contain"
              style={localStyles.streakIcon}
              accessibilityLabel="Streak icon"
            />
            <Text style={[localStyles.statLabel, {color: colors.pink}]}>
              DAY STREAK
            </Text>
          </View>
          <Text style={[localStyles.statValue, {color: colors.ink}]}>
            {dayStreak} {dayStreak === 1 ? 'day' : 'days'}
          </Text>
          <Text style={[localStyles.statNote, {color: colors.muted}]}>
            {dayStreak ? 'Keep it going!' : 'Start your streak today'}
          </Text>
        </View>
        <View style={[localStyles.statCard, {backgroundColor: '#DDF4EA'}]}>
          <View style={localStyles.statLabelRow}>
            <CircleCheckBig size={18} color="#379E7B" />
            <Text style={[localStyles.statLabel, {color: '#379E7B'}]}>
              THIS WEEK
            </Text>
          </View>
          <Text style={[localStyles.statValue, {color: colors.ink}]}>
            {thisWeekSessions.length} of {WEEKLY_SESSION_GOAL}
          </Text>
          <Text style={[localStyles.statNote, {color: colors.muted}]}>
            sessions done
          </Text>
        </View>
      </View>

      <View
        style={[
          styles.card,
          localStyles.intensityCard,
          {backgroundColor: colors.surface},
        ]}>
        <View style={localStyles.intensityHeader}>
          <Text style={[localStyles.intensityTitle, {color: colors.ink}]}>
            Recommended intensity
          </Text>
          <View
            style={[
              localStyles.intensityBadge,
              {backgroundColor: '#F9E8EF', borderColor: '#E8C6D3'},
            ]}>
            <Text style={[localStyles.intensityBadgeText, {color: colors.ink}]}>
              Standard
            </Text>
          </View>
        </View>
        <View style={localStyles.metricsRow}>
          {INTENSITY_METRICS.map(metric => (
            <View key={metric.label} style={localStyles.metric}>
              <Text style={[localStyles.metricValue, {color: colors.pink}]}>
                {metric.value}
              </Text>
              <Text style={[localStyles.metricLabel, {color: colors.muted}]}>
                {metric.label}
              </Text>
            </View>
          ))}
        </View>
        <Text style={[localStyles.intensityNote, {color: colors.muted}]}>
          Example only: work up to 10–15 repetitions if advised. Hold times can
          vary, so ask your healthcare provider for a plan that suits you.
        </Text>
      </View>

      <View style={[styles.card, localStyles.startCard, {backgroundColor: colors.surface}]}>
        <Text style={[localStyles.startTitle, {color: colors.ink}]}>
          Ready for a guided session?
        </Text>
        <Text style={[localStyles.sessionHint, {color: colors.muted}]}>
          Follow the squeeze and relax cues at your own pace.
        </Text>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => startSession(10)}
          style={[
            localStyles.primarySessionButton,
            {backgroundColor: colors.pink},
          ]}>
          <Play size={18} color="#FFFFFF" fill="#FFFFFF" />
          <Text style={[localStyles.primarySessionText, {color: '#FFFFFF'}]}>
            Start Session
          </Text>
        </TouchableOpacity>
      </View>

      <Text style={[styles.sectionTitle, {color: colors.ink}]}>
        Quick actions
      </Text>
      <View style={localStyles.quickActionsGrid}>
        {quickActions.map(({title, subtitle, Icon, image, onPress}) => (
          <TouchableOpacity
            key={title}
            accessibilityRole="button"
            accessibilityLabel={`${title}. ${subtitle}`}
            onPress={onPress}
            style={[
              localStyles.quickActionCard,
              {backgroundColor: colors.surface, borderColor: '#F1DDE5'},
            ]}>
            <View style={localStyles.quickActionHeader}>
              <View
                style={[
                  localStyles.quickActionIcon,
                  {backgroundColor: '#F8E8EE'},
                ]}>
                {image ? (
                  <Image
                    source={image}
                    resizeMode="contain"
                    style={localStyles.quickActionImage}
                    accessibilityIgnoresInvertColors
                  />
                ) : (
                  <Icon size={28} color={colors.pink} />
                )}
              </View>
              <View
                style={[
                  localStyles.quickActionArrow,
                  {backgroundColor: '#F8E8EE'},
                ]}>
                <Play size={13} color={colors.pink} />
              </View>
            </View>
            <Text style={[localStyles.quickActionTitle, {color: colors.ink}]}>
              {title}
            </Text>
            <Text style={[localStyles.quickActionSubtitle, {color: colors.muted}]}>
              {subtitle}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {showAllSessions ? (
        <>
          <View style={localStyles.historyHeader}>
            <Text style={[styles.sectionTitle, {color: colors.ink}]}>
              Session history
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => setShowAllSessions(false)}>
              <Text style={[localStyles.seeAll, {color: colors.pink}]}>
                Close
              </Text>
            </TouchableOpacity>
          </View>
          {sessionsToShow.length ? (
            sessionsToShow.map(session => (
              <View
                key={session.id}
                style={[
                  styles.entry,
                  {backgroundColor: colors.surface, borderColor: colors.border},
                ]}>
                <Text style={[styles.entryTitle, {color: colors.ink}]}>
                  {new Date(session.endedAt).toLocaleString([], {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </Text>
                <Text style={[styles.entryDetails, {color: colors.muted}]}>
                  {`${session.repetitions} ${
                    session.repetitions === 1 ? 'repetition' : 'repetitions'
                  } · ${formatTimer(session.durationSeconds)}`}
                </Text>
              </View>
            ))
          ) : (
            <HealthEmptyState
              title="No sessions yet"
              message="Completed sessions will appear here."
            />
          )}
        </>
      ) : null}

      <View style={[styles.card, localStyles.weeklyCard, {backgroundColor: colors.surface}]}>
        <View style={localStyles.weeklyHeader}>
          <Text style={[localStyles.weeklyTitle, {color: colors.ink}]}>
            Weekly progress
          </Text>
          <Text style={[localStyles.weeklyTarget, {color: colors.muted}]}>
            Target 3 a day
          </Text>
        </View>
        <View
          accessibilityLabel="Weekly Kegel session progress"
          style={localStyles.chartArea}>
          <View style={localStyles.chartYAxis}>
            {[3, 2, 1, 0].map(value => (
              <Text key={value} style={[localStyles.chartAxisLabel, {color: colors.muted}]}>
                {value}
              </Text>
            ))}
          </View>
          <View style={localStyles.chartColumns}>
            <View style={[localStyles.chartTargetLine, {borderColor: colors.border}]} />
            {weekDays.map((day, index) => (
              <View key={`${day.label}-${index}`} style={localStyles.chartColumn}>
                <View style={localStyles.chartBarTrack}>
                  <View
                    style={[
                      localStyles.chartBar,
                      {
                        height: `${Math.min(day.count, 3) * 33.333}%`,
                        backgroundColor: colors.pink,
                      },
                    ]}
                  />
                </View>
                <Text style={[localStyles.chartDay, {color: colors.muted}]}>
                  {day.label}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </View>

      <Text style={[styles.sectionTitle, {color: colors.ink}]}>
        Training tips
      </Text>
      <View style={[styles.card, localStyles.trainingCard]}>
        <Text style={[styles.infoText, {color: colors.ink}]}>
          Ask your healthcare provider whether pelvic floor exercises are
          appropriate for you. Follow their plan for pace and repetitions.
        </Text>
        {guidance.map((step, index) => (
          <View key={step.title} style={localStyles.trainingTip}>
            <View
              style={[
                localStyles.tipNumber,
                {backgroundColor: colors.surface},
              ]}>
              <Text style={[localStyles.tipNumberText, {color: colors.pink}]}>
                {index + 1}
              </Text>
            </View>
            <View style={localStyles.tipCopy}>
              <Text style={[localStyles.tipTitle, {color: colors.ink}]}>
                {step.title.replace(/^\d+\.\s*/, '')}
              </Text>
              <Text style={[localStyles.infoText, {color: colors.muted}]}>
                {step.body}
              </Text>
            </View>
          </View>
        ))}
        <Text style={[localStyles.safetyNote, {color: colors.ink}]}>
          Don’t practise by stopping your urine stream. Stop if you feel pain or
          discomfort and check in with your healthcare provider.
        </Text>
      </View>
    </HealthTrackerLayout>
  );
};

const localStyles = StyleSheet.create({
  infoButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pregnancyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 24,
    minHeight: 178,
    padding: 18,
    marginBottom: 14,
  },
  pregnancyCopy: {flex: 1, paddingRight: 4},
  trimester: {fontSize: 22, fontWeight: '700'},
  week: {fontSize: 16, marginTop: 12},
  pregnancyNote: {fontSize: 13, lineHeight: 19, marginTop: 10},
  pregnancyArt: {
    width: 112,
    height: 140,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pregnancyImage: {width: 108, height: 128},
  timerBadge: {
    position: 'absolute',
    right: -2,
    top: 10,
    minWidth: 46,
    height: 32,
    paddingHorizontal: 7,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  timerBadgeText: {fontSize: 11, fontWeight: '800'},
  statsRow: {flexDirection: 'row', gap: 12, marginBottom: 4},
  statCard: {
    flex: 1,
    minHeight: 126,
    borderRadius: 22,
    padding: 14,
    marginBottom: 12,
    justifyContent: 'center',
  },
  statLabelRow: {flexDirection: 'row', alignItems: 'center', gap: 8},
  streakIcon: {width: 22, height: 22},
  statLabel: {fontSize: 12, fontWeight: '700'},
  statValue: {fontSize: 23, fontWeight: '800', marginTop: 10},
  statNote: {fontSize: 12, marginTop: 6},
  intensityCard: {borderRadius: 22, padding: 18},
  intensityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  intensityTitle: {fontSize: 17, fontWeight: '700', flexShrink: 1},
  intensityBadge: {
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginLeft: 8,
  },
  intensityBadgeText: {fontSize: 12, fontWeight: '600'},
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 18,
  },
  metric: {flex: 1, alignItems: 'center'},
  metricValue: {fontSize: 24, fontWeight: '800'},
  metricLabel: {fontSize: 12, marginTop: 4},
  intensityNote: {fontSize: 13, lineHeight: 20, marginTop: 18},
  startCard: {alignItems: 'stretch', padding: 18},
  startTitle: {fontSize: 18, fontWeight: '700'},
  timer: {fontSize: 44, fontWeight: '800', letterSpacing: 1},
  sessionHint: {fontSize: 13, lineHeight: 19, marginTop: 6},
  primarySessionButton: {
    minHeight: 54,
    width: '100%',
    borderRadius: 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 16,
  },
  primarySessionText: {fontSize: 16, fontWeight: '800'},
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  quickActionCard: {
    width: '48.5%',
    minHeight: 158,
    borderWidth: 1,
    borderRadius: 22,
    padding: 14,
    marginBottom: 12,
    justifyContent: 'space-between',
  },
  quickActionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  quickActionIcon: {
    width: 58,
    height: 58,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActionImage: {width: 44, height: 44},
  quickActionArrow: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActionTitle: {
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 10,
  },
  quickActionSubtitle: {
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
    marginTop: 4,
  },
  weeklyCard: {padding: 18},
  weeklyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  weeklyTitle: {fontSize: 18, fontWeight: '700'},
  weeklyTarget: {fontSize: 12},
  chartArea: {height: 190, flexDirection: 'row', marginTop: 18},
  chartYAxis: {
    width: 22,
    height: 160,
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  chartAxisLabel: {fontSize: 11},
  chartColumns: {
    flex: 1,
    height: 190,
    flexDirection: 'row',
    justifyContent: 'space-around',
    position: 'relative',
  },
  chartTargetLine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    borderTopWidth: 1,
    borderStyle: 'dashed',
  },
  chartColumn: {flex: 1, alignItems: 'center', justifyContent: 'flex-end'},
  chartBarTrack: {
    height: 160,
    width: '72%',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  chartBar: {width: '58%', minHeight: 2, borderRadius: 5},
  chartDay: {fontSize: 11, marginTop: 8},
  trainingCard: {backgroundColor: '#FFF4D8', borderColor: '#F6E6B9'},
  trainingTip: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 16,
  },
  tipNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  tipNumberText: {fontSize: 13, fontWeight: '800'},
  tipCopy: {flex: 1},
  tipTitle: {fontSize: 13, fontWeight: '800', marginBottom: 3},
  infoText: {fontSize: 12, lineHeight: 18},
  safetyNote: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '600',
    marginTop: 18,
  },
  historyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  seeAll: {fontSize: 13, fontWeight: '700', marginBottom: 10},
});

export default KegelExerciseScreen;
