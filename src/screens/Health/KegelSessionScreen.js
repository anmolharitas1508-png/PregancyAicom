import React, {useEffect, useRef, useState} from 'react';
import {
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import {Pause, Play, X} from 'lucide-react-native';
import Svg, {Circle} from 'react-native-svg';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useHealthData} from '../../state/HealthDataContext';
import {useAppTheme} from '../../state/ThemeContext';
import {createRecordId} from '../../services/health/recordService';
import {formatTimer} from '../../components/health/KickSessionRow';

const HOLD_SECONDS = 3;
const REST_SECONDS = 3;
const GET_READY_SECONDS = 3;
const DEFAULT_REPETITIONS = 10;
const MAX_REPETITIONS = 30;
const RING_STROKE = 12;

const phaseContent = {
  ready: {
    title: 'Get ready',
    instruction: 'Sit or lie comfortably and breathe normally.',
  },
  squeeze: {
    title: 'Squeeze',
    instruction: 'Squeeze and lift gently, and keep breathing.',
  },
  rest: {
    title: 'Relax',
    instruction: 'Let your pelvic floor relax fully.',
  },
  complete: {
    title: 'Session complete',
    instruction: 'Take a moment to relax. You did great.',
  },
};

const KegelSessionScreen = ({navigation, route}) => {
  const {colors} = useAppTheme();
  const {updateHealthData} = useHealthData();
  const {width} = useWindowDimensions();
  const requestedRepetitions = route?.params?.targetRepetitions;
  const targetRepetitions =
    Number.isInteger(requestedRepetitions) &&
    requestedRepetitions >= 1 &&
    requestedRepetitions <= MAX_REPETITIONS
      ? requestedRepetitions
      : DEFAULT_REPETITIONS;
  const [phase, setPhase] = useState('ready');
  const [secondsLeft, setSecondsLeft] = useState(GET_READY_SECONDS);
  const [completedRepetitions, setCompletedRepetitions] = useState(0);
  const [paused, setPaused] = useState(false);
  const startedAtRef = useRef(Date.now());
  const savedRef = useRef(false);
  const ringSize = Math.min(width - 72, 320);
  const ringCenter = ringSize / 2;
  const ringRadius = (ringSize - RING_STROKE) / 2;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const phaseDuration =
    phase === 'ready' ? GET_READY_SECONDS : phase === 'squeeze' ? HOLD_SECONDS : REST_SECONDS;
  const phaseProgress =
    phase === 'complete' ? 1 : (phaseDuration - secondsLeft) / phaseDuration;
  const ringOffset = ringCircumference * (1 - phaseProgress);
  const content = phaseContent[phase];
  const activeRepetition = Math.min(
    completedRepetitions + (phase === 'complete' ? 0 : 1),
    targetRepetitions,
  );

  const saveSession = repetitionCount => {
    if (savedRef.current || repetitionCount < 1) {
      return;
    }
    savedRef.current = true;
    const endedAt = Date.now();
    const session = {
      id: createRecordId(),
      startedAt: startedAtRef.current,
      endedAt,
      durationSeconds: Math.floor((endedAt - startedAtRef.current) / 1000),
      repetitions: repetitionCount,
    };
    updateHealthData('kegelExerciseSessions', current =>
      [session, ...(Array.isArray(current) ? current : [])].slice(0, 100),
    );
  };

  useEffect(() => {
    if (paused || phase === 'complete') {
      return undefined;
    }
    const timer = setTimeout(() => {
      if (secondsLeft > 1) {
        setSecondsLeft(value => value - 1);
      } else if (phase === 'ready') {
        setPhase('squeeze');
        setSecondsLeft(HOLD_SECONDS);
      } else if (phase === 'squeeze') {
        setPhase('rest');
        setSecondsLeft(REST_SECONDS);
      } else {
        const nextCount = completedRepetitions + 1;
        setCompletedRepetitions(nextCount);
        if (nextCount >= targetRepetitions) {
          saveSession(nextCount);
          setPhase('complete');
          setSecondsLeft(0);
        } else {
          setPhase('squeeze');
          setSecondsLeft(HOLD_SECONDS);
        }
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, [
    completedRepetitions,
    paused,
    phase,
    secondsLeft,
    targetRepetitions,
  ]);

  const exitSession = () => {
    if (phase !== 'complete') {
      saveSession(completedRepetitions);
    }
    navigation.goBack();
  };

  const confirmExit = () =>
    Alert.alert(
      'End this session?',
      completedRepetitions
        ? `${completedRepetitions} completed ${
            completedRepetitions === 1 ? 'repetition' : 'repetitions'
          } will be saved.`
        : 'Your session progress will be discarded.',
      [
        {text: 'Keep going', style: 'cancel'},
        {text: 'End session', style: 'destructive', onPress: exitSession},
      ],
    );

  const togglePaused = () => setPaused(value => !value);
  const completed = phase === 'complete';
  const progressSegments = Array.from(
    {length: targetRepetitions},
    (_, index) => index < completedRepetitions,
  );

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={[localStyles.safeArea, {backgroundColor: colors.background}]}>
      <View style={localStyles.container}>
        <View style={localStyles.header}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="End Kegel session"
            onPress={completed ? navigation.goBack : confirmExit}
            style={[
              localStyles.closeButton,
              {backgroundColor: colors.surface, borderColor: colors.border},
            ]}>
            <X size={25} color={colors.ink} />
          </TouchableOpacity>
          <Text style={[localStyles.headerTitle, {color: colors.ink}]}>
            Kegel Session
          </Text>
          <View style={localStyles.headerSpacer} />
        </View>

        <View
          accessibilityLabel={`${completedRepetitions} of ${targetRepetitions} repetitions completed`}
          style={localStyles.progressSegments}>
          {progressSegments.map((isComplete, index) => (
            <View
              key={index}
              style={[
                localStyles.progressSegment,
                {
                  backgroundColor: isComplete
                    ? colors.pink
                    : colors.palePink,
                },
              ]}
            />
          ))}
        </View>

        <Text style={[localStyles.repLabel, {color: colors.muted}]}>
          {completed
            ? `${targetRepetitions} repetitions completed`
            : `Repetition ${activeRepetition} of ${targetRepetitions}`}
        </Text>

        <View style={localStyles.sessionContent}>
          <View
            accessibilityLabel={
              completed
                ? 'Session complete'
                : `${content.title}, ${secondsLeft} seconds remaining`
            }
            style={[
              localStyles.timerCircle,
              {width: ringSize, height: ringSize},
            ]}>
            <Svg
              width={ringSize}
              height={ringSize}
              style={StyleSheet.absoluteFill}>
              <Circle
                cx={ringCenter}
                cy={ringCenter}
                r={ringRadius}
                fill="none"
                stroke={colors.palePink}
                strokeWidth={RING_STROKE}
              />
              <Circle
                cx={ringCenter}
                cy={ringCenter}
                r={ringRadius}
                fill="none"
                stroke={colors.pink}
                strokeWidth={RING_STROKE}
                strokeDasharray={[
                  ringCircumference,
                  ringCircumference,
                ]}
                strokeDashoffset={ringOffset}
                strokeLinecap="round"
                rotation={-90}
                originX={ringCenter}
                originY={ringCenter}
              />
            </Svg>
            <View
              style={[
                localStyles.timerInner,
                {
                  width: ringSize - 54,
                  height: ringSize - 54,
                  backgroundColor: '#F9DDE8',
                },
              ]}>
              <Text style={[localStyles.phaseTitle, {color: colors.ink}]}>
                {content.title}
              </Text>
              {completed ? null : (
                <Text style={[localStyles.seconds, {color: colors.ink}]}>
                  {secondsLeft}
                </Text>
              )}
            </View>
          </View>
          <Text style={[localStyles.instruction, {color: colors.muted}]}>
            {content.instruction}
          </Text>
        </View>

        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={
            completed ? 'Finish Kegel session' : paused ? 'Resume session' : 'Pause session'
          }
          onPress={completed ? navigation.goBack : togglePaused}
          style={[localStyles.pauseButton, {backgroundColor: colors.pink}]}>
          {completed ? (
            <Text style={localStyles.pauseLabel}>Done</Text>
          ) : paused ? (
            <>
              <Play size={20} color="#FFFFFF" fill="#FFFFFF" />
              <Text style={localStyles.pauseLabel}>Resume</Text>
            </>
          ) : (
            <>
              <Pause size={20} color="#FFFFFF" fill="#FFFFFF" />
              <Text style={localStyles.pauseLabel}>Pause</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const localStyles = StyleSheet.create({
  safeArea: {flex: 1},
  container: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 14,
  },
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    position: 'absolute',
    left: 52,
    right: 52,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '700',
  },
  headerSpacer: {width: 44, height: 44},
  progressSegments: {
    flexDirection: 'row',
    gap: 5,
    marginTop: 28,
  },
  progressSegment: {height: 6, flex: 1, borderRadius: 4},
  repLabel: {fontSize: 12, textAlign: 'center', marginTop: 12},
  sessionContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 16,
  },
  timerCircle: {alignItems: 'center', justifyContent: 'center'},
  timerInner: {
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  phaseTitle: {fontSize: 24, fontWeight: '600', textAlign: 'center'},
  seconds: {fontSize: 56, fontWeight: '800', marginTop: 4},
  instruction: {
    fontSize: 17,
    lineHeight: 25,
    textAlign: 'center',
    marginTop: 28,
    maxWidth: 360,
  },
  pauseButton: {
    minHeight: 56,
    borderRadius: 30,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  pauseLabel: {fontSize: 18, fontWeight: '700', color: '#FFFFFF'},
});

export default KegelSessionScreen;
