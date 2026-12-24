// Animated answer card used by the onboarding questions: icon, label and a
// radio (single choice) or checkbox (multiple choice) on the right. The icon
// is the option's `icon_url` from GET /onboarding/steps; an option without
// one (or whose picture fails to load) shows no icon.
import React, {memo, useEffect, useState} from 'react';
import {Image, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {Check} from 'lucide-react-native';
import AnimatedReanimated, {
  Easing,
  ZoomIn,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {useAppTheme} from '../../state/ThemeContext';

const OPTION_ENTER_MS = 240;
const OPTION_STAGGER_MS = 40;
const OPTION_RISE_DISTANCE = 12;
const EASE_OUT = Easing.out(Easing.cubic);

// Subtle fade + slide-up entrance, staggered by option position.
const createOptionEntering = index => {
  const delay = index * OPTION_STAGGER_MS;
  return () => {
    'worklet';
    return {
      initialValues: {
        opacity: 0,
        transform: [{translateY: OPTION_RISE_DISTANCE}],
      },
      animations: {
        opacity: withDelay(
          delay,
          withTiming(1, {duration: OPTION_ENTER_MS, easing: EASE_OUT}),
        ),
        transform: [
          {
            translateY: withDelay(
              delay,
              withTiming(0, {duration: OPTION_ENTER_MS, easing: EASE_OUT}),
            ),
          },
        ],
      },
    };
  };
};

// `value` defaults to `label`; onSelect receives (questionId, value).
const OnboardingOption = memo(
  ({
    label,
    value = label,
    iconUrl,
    index,
    selected,
    onSelect,
    accessibilityRole,
    questionId,
  }) => {
    const {colors: theme} = useAppTheme();
    const {surface, palePink, pink, ink} = theme;
    const scale = useSharedValue(1);
    const selection = useSharedValue(selected ? 1 : 0);
    const [iconFailed, setIconFailed] = useState(false);
    useEffect(() => setIconFailed(false), [iconUrl]);
    const showPicture = Boolean(iconUrl) && !iconFailed;
    const selectionControlStyle = {
      borderColor: selected ? pink : theme.border,
      backgroundColor: selected ? pink : 'transparent',
    };

    useEffect(() => {
      selection.value = withTiming(selected ? 1 : 0, {duration: 180});
    }, [selected, selection]);

    const surfaceStyle = useAnimatedStyle(() => ({
      backgroundColor: interpolateColor(
        selection.value,
        [0, 1],
        [surface, palePink],
      ),
      borderColor: interpolateColor(
        selection.value,
        [0, 1],
        [theme.border, pink],
      ),
      transform: [{scale: scale.value}],
    }), [surface, palePink, theme.border, pink]);

    const handlePressIn = () => {
      scale.value = withTiming(0.97, {duration: 90});
    };
    const handlePressOut = () => {
      scale.value = withSpring(1, {damping: 14, stiffness: 260});
    };

    return (
      // The entering animation lives on its own wrapper so it never fights
      // with the press-scale transform on the inner surface.
      <AnimatedReanimated.View entering={createOptionEntering(index)}>
        <TouchableOpacity
          accessibilityRole={accessibilityRole}
          accessibilityState={{
            selected,
            checked: accessibilityRole === 'checkbox' ? selected : undefined,
          }}
          onPress={() => onSelect(questionId, value)}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          activeOpacity={0.9}>
          <AnimatedReanimated.View style={[styles.option, surfaceStyle]}>
            {showPicture ? (
              <View
                style={[
                  styles.optionPictureWrap,
                  {backgroundColor: palePink},
                ]}>
                <Image
                  accessibilityIgnoresInvertColors
                  onError={() => setIconFailed(true)}
                  resizeMode="contain"
                  source={{uri: iconUrl}}
                  style={styles.optionPicture}
                  testID={`option-icon-${value}`}
                />
              </View>
            ) : null}
            <Text style={[styles.optionText, {color: ink}]}>{label}</Text>
            <View
              style={[
                accessibilityRole === 'checkbox' ? styles.checkbox : styles.radio,
                selectionControlStyle,
              ]}>
              {selected ? (
                <AnimatedReanimated.View entering={ZoomIn.duration(160)}>
                  <Check
                    size={accessibilityRole === 'checkbox' ? 15 : 13}
                    color="#FFFFFF"
                    strokeWidth={accessibilityRole === 'checkbox' ? 2 : 3}
                  />
                </AnimatedReanimated.View>
              ) : null}
            </View>
          </AnimatedReanimated.View>
        </TouchableOpacity>
      </AnimatedReanimated.View>
    );
  },
);

const styles = StyleSheet.create({
  option: {
    minHeight: 58,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#A55D77',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 1,
  },
  optionPictureWrap: {
    width: 48,
    height: 48,
    borderRadius: 14,
    marginRight: 10,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionPicture: {
    width: 44,
    height: 44,
  },
  optionText: {
    flex: 1,
    paddingLeft: 4,
    fontSize: 14,
    fontWeight: '600',
  },
  radio: {
    width: 21,
    height: 21,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  checkbox: {
    width: 21,
    height: 21,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
});

export default OnboardingOption;
