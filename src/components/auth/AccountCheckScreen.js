import React, {useContext, useEffect, useRef, useState} from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  Easing,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  SafeAreaInsetsContext,
  SafeAreaView,
} from 'react-native-safe-area-context';
import {Check, CloudOff} from 'lucide-react-native';
import Svg, {Path, Polyline} from 'react-native-svg';
import {useAuth} from '../../state/AuthContext';
import {useAppTheme} from '../../state/ThemeContext';

// Loading view while the account is checked. The step rows follow the real
// stages in AuthContext: POST /auth/session (backendUser) ->
// GET /onboarding/status (onboardingStatus) -> the navigator leaves this
// screen. Animations use the native driver and stop on unmount.
// Subtitles per stage: one set while questions are still to answer (new
// user, or GET /onboarding/status says completed === false), one for a
// returning user (completed === true).
const QUESTION_STAGES = [
  'Setting things up for you',
  'Getting your questions ready',
  'Just a few questions to go',
];
const RETURNING_STAGES = [
  'Getting your journey ready',
  'Looking up your answers',
  'Almost there, Mommy',
];
const STEP_SIGN_IN = 'Signing you in';
const STEP_PROFILE = 'Checking your profile';
const STEP_QUESTIONS = 'Loading your questions';
const STEP_WEEK = 'Preparing your week';

// "Asha", from " asha " (first name only, first letter capitalised).
export const greetingName = firstName => {
  const name = String(firstName || '').trim().split(/\s+/)[0] || '';
  return name ? name.charAt(0).toUpperCase() + name.slice(1) : '';
};

// Signup: never a name. Login: the first_name from /auth/session, if any.
export const greetingFor = (isNewUser, backendUser) => {
  const name = isNewUser ? '' : greetingName(backendUser?.first_name);
  return `Welcome back, ${name || 'Mommy'}`;
};
const TIPS = [
  "Did you know? Your baby's heart starts beating around week 6.",
  'Tip: Drink 8 to 10 glasses of water a day.',
  'Did you know? Babies can hear sounds by week 18.',
];
const SLOW_AFTER_MS = 12000;
const TIP_EVERY_MS = 3000;

const lightPalette = {
  background: '#FFF5FA',
  pink: '#EE2A8C',
  ink: '#1E1A4D',
  muted: '#6B6585',
  border: '#F6DCE8',
  card: '#FFFFFF',
  pending: '#B9B3CF',
  tip: '#8E87A8',
  blobTop: '#FDE3EF',
  blobBottom: '#F8E9F7',
  heartCircle: '#FFFFFF',
};

const darkPaletteFrom = colors => ({
  background: colors.background,
  pink: colors.pink,
  ink: colors.ink,
  muted: colors.muted,
  border: colors.border,
  card: colors.surface,
  pending: colors.border,
  tip: colors.muted,
  blobTop: colors.palePink,
  blobBottom: colors.surface,
  heartCircle: colors.surface,
});

const useReduceMotion = () => {
  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then(enabled => active && setReduceMotion(Boolean(enabled)))
      .catch(() => {});
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      enabled => setReduceMotion(Boolean(enabled)),
    );
    return () => {
      active = false;
      subscription?.remove?.();
    };
  }, []);
  return reduceMotion;
};

// Pink heart with a white pulse line (react-native-svg).
const PulseHeart = ({color}) => (
  <Svg width={52} height={52} viewBox="0 0 24 24">
    <Path
      d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"
      fill={color}
    />
    <Polyline
      points="5.5 10.5 8.5 10.5 10 8 12 13 13.5 10.5 18.5 10.5"
      fill="none"
      stroke="#FFFFFF"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const StepSpinner = ({color, reduceMotion}) => {
  const spin = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduceMotion) {
      return undefined;
    }
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 900,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [reduceMotion, spin]);
  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });
  return (
    <Animated.View
      style={[
        styles.stepIcon,
        styles.spinner,
        {borderColor: color},
        {transform: [{rotate}]},
      ]}
    />
  );
};

const ProfileLoadingView = ({isNewUser}) => {
  const {colors, isDark} = useAppTheme();
  const palette = isDark ? darkPaletteFrom(colors) : lightPalette;
  const {backendUser, onboardingStatus, retryAccountCheck} = useAuth();
  const reduceMotion = useReduceMotion();
  // Keeps the tip above the Android navigation bar (edge-to-edge).
  const bottomInset = useContext(SafeAreaInsetsContext)?.bottom ?? 0;

  // 0: POST /auth/session running, 1: GET /onboarding/status running,
  // 3: status received (all three ticks, held ~400ms by the navigator).
  const stage = onboardingStatus ? 3 : backendUser ? 1 : 0;
  const questionsAhead = onboardingStatus
    ? onboardingStatus.completed === false
    : Boolean(isNewUser);
  const subtitle = (questionsAhead ? QUESTION_STAGES : RETURNING_STAGES)[
    Math.min(stage, 2)
  ];
  const steps = [
    STEP_SIGN_IN,
    STEP_PROFILE,
    questionsAhead ? STEP_QUESTIONS : STEP_WEEK,
  ];
  // The greeting waits for /auth/session, so it never shows "Mommy" first
  // and then switches to the name.
  const sessionReady = Boolean(backendUser);
  const titleIn = useRef(new Animated.Value(sessionReady ? 1 : 0)).current;

  const heart = useRef(new Animated.Value(1)).current;
  const heartOpacity = useRef(new Animated.Value(1)).current;
  const rippleA = useRef(new Animated.Value(0)).current;
  const rippleB = useRef(new Animated.Value(0)).current;
  const orbit = useRef(new Animated.Value(0)).current;
  const stageIn = useRef(new Animated.Value(1)).current;
  const tipOpacity = useRef(new Animated.Value(1)).current;
  const [tipIndex, setTipIndex] = useState(0);
  const [slow, setSlow] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [retrying, setRetrying] = useState(false);

  // Heart, ripples and orbit. Reduced motion: only a gentle fade.
  useEffect(() => {
    const beat = (toValue, duration) =>
      Animated.timing(heart, {
        toValue,
        duration,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      });
    const ripple = value =>
      Animated.loop(
        Animated.timing(value, {
          toValue: 1,
          duration: 2400,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      );
    const loops = reduceMotion
      ? [
          Animated.loop(
            Animated.sequence([
              Animated.timing(heartOpacity, {
                toValue: 0.7,
                duration: 700,
                useNativeDriver: true,
              }),
              Animated.timing(heartOpacity, {
                toValue: 1,
                duration: 700,
                useNativeDriver: true,
              }),
            ]),
          ),
        ]
      : [
          // 1 -> 1.12 -> 1 -> 1.08 -> 1 over 1.4s.
          Animated.loop(
            Animated.sequence([
              beat(1.12, 180),
              beat(1, 180),
              beat(1.08, 160),
              beat(1, 180),
              Animated.delay(700),
            ]),
          ),
          ripple(rippleA),
          Animated.sequence([Animated.delay(1200), ripple(rippleB)]),
          Animated.loop(
            Animated.timing(orbit, {
              toValue: 1,
              duration: 6000,
              easing: Easing.linear,
              useNativeDriver: true,
            }),
          ),
        ];
    heart.setValue(1);
    heartOpacity.setValue(1);
    rippleA.setValue(0);
    rippleB.setValue(0);
    loops.forEach(loop => loop.start());
    return () => loops.forEach(loop => loop.stop());
  }, [heart, heartOpacity, orbit, reduceMotion, rippleA, rippleB]);

  // Subtitle fades and slides up whenever the stage changes.
  useEffect(() => {
    stageIn.setValue(0);
    const animation = Animated.timing(stageIn, {
      toValue: 1,
      duration: reduceMotion ? 200 : 320,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [reduceMotion, stage, stageIn]);

  // The greeting fades in once /auth/session has answered.
  useEffect(() => {
    if (!sessionReady) {
      titleIn.setValue(0);
      return undefined;
    }
    const animation = Animated.timing(titleIn, {
      toValue: 1,
      duration: reduceMotion ? 200 : 320,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [reduceMotion, sessionReady, titleIn]);

  // Tips change every 3s with a fade.
  useEffect(() => {
    let fade;
    const timer = setInterval(() => {
      fade = Animated.timing(tipOpacity, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      });
      fade.start(({finished}) => {
        if (!finished) {
          return;
        }
        setTipIndex(index => (index + 1) % TIPS.length);
        fade = Animated.timing(tipOpacity, {
          toValue: 1,
          duration: 260,
          useNativeDriver: true,
        });
        fade.start();
      });
    }, TIP_EVERY_MS);
    return () => {
      clearInterval(timer);
      fade?.stop();
    };
  }, [tipOpacity]);

  // "Taking longer than usual" after 12s; restarts after each retry.
  useEffect(() => {
    setSlow(false);
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, [attempt]);

  const retry = async () => {
    if (retrying) {
      return;
    }
    setRetrying(true);
    setAttempt(value => value + 1);
    try {
      await retryAccountCheck();
    } finally {
      setRetrying(false);
    }
  };

  const rippleStyle = value => ({
    borderColor: palette.pink,
    opacity: value.interpolate({inputRange: [0, 1], outputRange: [0.55, 0]}),
    transform: [
      {scale: value.interpolate({inputRange: [0, 1], outputRange: [0.6, 1.5]})},
    ],
  });
  const orbitRotate = orbit.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <SafeAreaView
      style={[styles.loadingContainer, {backgroundColor: palette.background}]}>
      <View
        pointerEvents="none"
        style={[styles.blobTop, {backgroundColor: palette.blobTop}]}
      />
      <View
        pointerEvents="none"
        style={[styles.blobBottom, {backgroundColor: palette.blobBottom}]}
      />

      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={styles.animation}>
        {reduceMotion ? null : (
          <>
            <Animated.View style={[styles.ripple, rippleStyle(rippleA)]} />
            <Animated.View style={[styles.ripple, rippleStyle(rippleB)]} />
            <Animated.View
              style={[styles.orbit, {transform: [{rotate: orbitRotate}]}]}>
              <View style={[styles.dot, styles.dotPink, {backgroundColor: palette.pink}]} />
              <View style={[styles.dot, styles.dotLight]} />
              <View style={[styles.dot, styles.dotLavender]} />
            </Animated.View>
          </>
        )}
        <View
          style={[
            styles.heartCircle,
            {backgroundColor: palette.heartCircle, borderColor: palette.border},
          ]}>
          <Animated.View
            style={{opacity: heartOpacity, transform: [{scale: heart}]}}>
            <PulseHeart color={palette.pink} />
          </Animated.View>
        </View>
      </View>

      <Animated.Text
        accessibilityRole="header"
        style={[styles.welcome, {color: palette.ink, opacity: titleIn}]}>
        {/* A blank line of the same height until /auth/session returns. */}
        {sessionReady ? greetingFor(isNewUser, backendUser) : ' '}
      </Animated.Text>
      <Animated.Text
        accessibilityLiveRegion="polite"
        style={[
          styles.stageText,
          {
            color: palette.muted,
            opacity: stageIn,
            transform: [
              {
                translateY: stageIn.interpolate({
                  inputRange: [0, 1],
                  outputRange: [8, 0],
                }),
              },
            ],
          },
        ]}>
        {subtitle}
      </Animated.Text>

      <View
        style={[
          styles.stepsCard,
          {backgroundColor: palette.card, borderColor: palette.border},
        ]}>
        {steps.map((label, index) => {
          const state = index < stage ? 'done' : index === stage ? 'current' : 'pending';
          return (
            <View
              key={label}
              accessibilityLabel={`${label}, ${state === 'done' ? 'done' : state === 'current' ? 'in progress' : 'waiting'}`}
              style={styles.stepRow}>
              {state === 'done' ? (
                <View style={[styles.stepIcon, {backgroundColor: palette.pink}]}>
                  <Check size={12} color="#FFFFFF" strokeWidth={3} />
                </View>
              ) : state === 'current' ? (
                <StepSpinner color={palette.pink} reduceMotion={reduceMotion} />
              ) : (
                <View
                  style={[styles.stepIcon, styles.stepPending, {borderColor: palette.pending}]}
                />
              )}
              <Text
                style={[
                  styles.stepText,
                  {color: state === 'pending' ? palette.pending : palette.ink},
                ]}>
                {label}
              </Text>
            </View>
          );
        })}
      </View>

      {slow ? (
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityState={{disabled: retrying, busy: retrying}}
          disabled={retrying}
          onPress={retry}
          style={styles.slowButton}>
          <Text style={[styles.slowText, {color: palette.muted}]}>
            Taking longer than usual.{' '}
            <Text style={[styles.slowRetry, {color: palette.pink}]}>
              {retrying ? 'Retrying…' : 'Retry'}
            </Text>
          </Text>
        </TouchableOpacity>
      ) : null}

      <Animated.Text
        style={[
          styles.tip,
          {color: palette.tip, opacity: tipOpacity, bottom: 28 + bottomInset},
        ]}>
        {TIPS[tipIndex]}
      </Animated.Text>
    </SafeAreaView>
  );
};

// Shown after sign-in (Google, email or phone) and on app start until the
// backend says whether this account has finished onboarding. Signed-in
// screens never render before that, so an incomplete user cannot reach Home.
const AccountCheckScreen = ({isNewUser = false}) => {
  const {colors} = useAppTheme();
  const {accountCheck, accountCheckError, retryAccountCheck, logout} =
    useAuth();
  const [retrying, setRetrying] = useState(false);

  const retry = async () => {
    if (retrying) {
      return;
    }
    setRetrying(true);
    try {
      await retryAccountCheck();
    } finally {
      setRetrying(false);
    }
  };

  if (accountCheck !== 'error') {
    return <ProfileLoadingView isNewUser={isNewUser} />;
  }

  const offline = accountCheckError?.status === 0;
  return (
    <SafeAreaView
      style={[styles.container, {backgroundColor: colors.background}]}>
      <View style={[styles.icon, {backgroundColor: colors.iconTile}]}>
        <CloudOff color={colors.iconTileInk} size={28} />
      </View>
      <Text style={[styles.title, {color: colors.ink}]}>
        {offline ? 'You are offline' : 'We could not check your account'}
      </Text>
      <Text style={[styles.message, {color: colors.muted}]}>
        {accountCheckError?.message ||
          'Something went wrong while loading your profile.'}
        {'\n'}You are still signed in. Please try again.
      </Text>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityState={{disabled: retrying, busy: retrying}}
        disabled={retrying}
        onPress={retry}
        style={[styles.primary, {backgroundColor: colors.pink}]}>
        {retrying ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.primaryText}>Try again</Text>
        )}
      </TouchableOpacity>
      <TouchableOpacity
        accessibilityRole="button"
        disabled={retrying}
        onPress={() => logout().catch(() => {})}
        style={styles.secondary}>
        <Text style={[styles.secondaryText, {color: colors.muted}]}>
          Sign out
        </Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  loadingContainer: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    overflow: 'hidden',
    paddingHorizontal: 28,
  },
  blobTop: {
    position: 'absolute',
    top: -70,
    right: -80,
    width: 220,
    height: 220,
    borderRadius: 110,
  },
  blobBottom: {
    position: 'absolute',
    bottom: 60,
    left: -60,
    width: 160,
    height: 160,
    borderRadius: 80,
  },
  animation: {
    width: 130,
    height: 130,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 26,
  },
  ripple: {
    position: 'absolute',
    width: 94,
    height: 94,
    borderRadius: 47,
    borderWidth: 2,
  },
  orbit: {
    position: 'absolute',
    width: 130,
    height: 130,
  },
  dot: {position: 'absolute'},
  // Three dots 120 degrees apart on a 61px radius around the centre (65, 65).
  dotPink: {width: 10, height: 10, borderRadius: 5, left: 60, top: -1},
  dotLight: {
    width: 8,
    height: 8,
    borderRadius: 4,
    left: 114,
    top: 91,
    backgroundColor: '#F7A8CB',
  },
  dotLavender: {
    width: 8,
    height: 8,
    borderRadius: 4,
    left: 8,
    top: 91,
    backgroundColor: '#C9B6F2',
  },
  heartCircle: {
    width: 94,
    height: 94,
    borderRadius: 47,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  welcome: {fontSize: 22, fontWeight: '600', textAlign: 'center'},
  stageText: {fontSize: 13, marginTop: 6, textAlign: 'center'},
  stepsCard: {
    width: 240,
    marginTop: 24,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 18,
    borderWidth: 1,
    gap: 12,
  },
  stepRow: {flexDirection: 'row', alignItems: 'center', gap: 12},
  stepIcon: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spinner: {borderWidth: 2, borderTopColor: 'transparent'},
  stepPending: {borderWidth: 1.5},
  stepText: {fontSize: 14, fontWeight: '500'},
  slowButton: {marginTop: 16, padding: 8},
  slowText: {fontSize: 13, textAlign: 'center'},
  slowRetry: {fontWeight: '700'},
  tip: {
    position: 'absolute',
    left: 32,
    right: 32,
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
  },
  icon: {
    alignItems: 'center',
    borderRadius: 32,
    height: 64,
    justifyContent: 'center',
    marginBottom: 18,
    width: 64,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
  },
  message: {
    fontSize: 14,
    lineHeight: 21,
    marginTop: 10,
    textAlign: 'center',
  },
  primary: {
    alignItems: 'center',
    alignSelf: 'stretch',
    borderRadius: 16,
    justifyContent: 'center',
    marginTop: 26,
    minHeight: 52,
  },
  primaryText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  secondary: {
    marginTop: 14,
    padding: 10,
  },
  secondaryText: {
    fontSize: 14,
    fontWeight: '700',
  },
});

export default AccountCheckScreen;
