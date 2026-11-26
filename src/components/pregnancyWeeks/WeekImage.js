import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, PanResponder, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import BabyWeekIllustration from './BabyWeekIllustration';
import { colors } from '../../theme/colors';

// Shows the week illustration "floating" on the page: a soft radial glow
// behind it (no hard frame), a gentle idle float, and a fade/slide when the
// week changes.
const WeekImage = ({ week, onSwipe, illustrationSize = 300 }) => {
  const size = illustrationSize;
  const opacity = useRef(new Animated.Value(1)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(1)).current;
  const float = useRef(new Animated.Value(0)).current;
  const previousRenderedWeek = useRef(week);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) =>
          Math.abs(gesture.dx) > 18 &&
          Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.25,
        onPanResponderRelease: (_, gesture) => {
          if (gesture.dx < -40) {
            onSwipe(1);
          } else if (gesture.dx > 40) {
            onSwipe(-1);
          }
        },
      }),
    [onSwipe],
  );

  // Gentle "breathing" float, like the baby is resting in the womb.
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(float, {
          toValue: 1,
          duration: 2200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(float, {
          toValue: 0,
          duration: 2200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [float]);

  useEffect(() => {
    if (previousRenderedWeek.current === week) {
      return;
    }
    const direction = week > previousRenderedWeek.current ? 1 : -1;
    previousRenderedWeek.current = week;
    opacity.setValue(0);
    scale.setValue(0.94);
    translateX.setValue(direction * 22);
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 320,
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.timing(translateX, {
        toValue: 0,
        duration: 320,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [opacity, scale, translateX, week]);

  const translateY = float.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -7],
  });

  return (
    <View
      {...panResponder.panHandlers}
      accessible
      accessibilityHint="Swipe left or right to change the week"
      accessibilityLabel={`Baby development at week ${week}`}
      style={[styles.wrapper, { width: size, height: size }]}
    >
      {/* Soft glow behind the baby */}
      <Svg height={size} style={StyleSheet.absoluteFill} width={size}>
        <Defs>
          <RadialGradient id="weekGlow" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={colors.surface} stopOpacity="1" />
            <Stop offset="0.6" stopColor={colors.palePink} stopOpacity="0.85" />
            <Stop offset="1" stopColor={colors.palePink} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} fill="url(#weekGlow)" r={size / 2} />
      </Svg>

      <Animated.View
        style={{
          opacity,
          transform: [{ translateX }, { translateY }, { scale }],
        }}
      >
        <BabyWeekIllustration size={size * 0.92} week={week} />
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    alignSelf: 'center',
    justifyContent: 'center',
  },
});

export default WeekImage;
