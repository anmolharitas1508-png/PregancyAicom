// Pill-shaped choice for multi-select onboarding questions (e.g. "Anything
// we should be mindful of?"): the API's icon, the label, and a pink fill
// when selected.
import React, {memo, useState} from 'react';
import {Image, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {useAppTheme} from '../../state/ThemeContext';

const ICON_SIZE = 20;

const OnboardingChip = memo(
  ({label, value, iconUrl, selected, disabled, onSelect, questionId}) => {
    const {colors: theme, isDark} = useAppTheme();
    const [iconFailed, setIconFailed] = useState(false);
    const showIcon = Boolean(iconUrl) && !iconFailed;
    // Dark mode: a light pink chip with dark text, as in the design.
    const selectedBackground = isDark ? '#F7BBD0' : theme.palePink;
    const selectedText = isDark ? '#21164D' : theme.ink;

    return (
      <TouchableOpacity
        accessibilityLabel={label}
        accessibilityRole="checkbox"
        accessibilityState={{checked: selected, disabled}}
        activeOpacity={0.75}
        disabled={disabled}
        onPress={() => onSelect(questionId, value)}
        style={[
          styles.chip,
          selected
            ? {backgroundColor: selectedBackground, borderColor: theme.pink}
            : {backgroundColor: theme.surface, borderColor: theme.border},
        ]}>
        {showIcon ? (
          <View style={styles.iconBox}>
            <Image
              accessibilityIgnoresInvertColors
              onError={() => setIconFailed(true)}
              resizeMode="contain"
              source={{uri: iconUrl}}
              style={styles.icon}
            />
          </View>
        ) : null}
        <Text
          style={[
            styles.label,
            {color: selected ? selectedText : theme.ink},
          ]}>
          {label}
        </Text>
      </TouchableOpacity>
    );
  },
);

const styles = StyleSheet.create({
  chip: {
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1.5,
    flexDirection: 'row',
    marginBottom: 10,
    marginRight: 10,
    maxWidth: '100%',
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  iconBox: {
    height: ICON_SIZE,
    marginRight: 8,
    width: ICON_SIZE,
  },
  icon: {
    height: ICON_SIZE,
    width: ICON_SIZE,
  },
  label: {
    flexShrink: 1,
    fontSize: 15,
    fontWeight: '600',
  },
});

export default OnboardingChip;
