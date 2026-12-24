import React, {forwardRef, useContext} from 'react';
import {Text, TextInput, View} from 'react-native';
import {healthStyles as styles} from './healthStyles';
import {KeyboardScrollContext} from './keyboardScrollContext';
import {useAppTheme} from '../../state/ThemeContext';

// `returnKeyType` + `onSubmitEditing` (optional) let a form move to the next
// field from the keyboard, e.g. "Next" on the doctor's name jumps to the
// specialization field.
const HealthInput = forwardRef(
  (
    {
      label,
      value,
      onChangeText,
      placeholder,
      keyboardType = 'default',
      multiline = false,
      style,
      maxLength,
      autoCapitalize,
      returnKeyType,
      onSubmitEditing,
    },
    ref,
  ) => {
    const {colors, isDark} = useAppTheme();
    const keyboardScroll = useContext(KeyboardScrollContext);
    const movesOn = Boolean(onSubmitEditing) && !multiline;
    return (
      <View style={style}>
        <Text style={[styles.label, {color: colors.ink}]}>{label}</Text>
        <TextInput
          ref={ref}
          autoCapitalize={autoCapitalize}
          // Keep the keyboard open while moving to the next field.
          submitBehavior={movesOn ? 'submit' : undefined}
          keyboardType={keyboardType}
          keyboardAppearance={isDark ? 'dark' : 'light'}
          maxLength={maxLength}
          multiline={multiline}
          onChangeText={onChangeText}
          onFocus={keyboardScroll.revealFocused}
          onSubmitEditing={onSubmitEditing}
          placeholder={placeholder}
          placeholderTextColor={colors.muted}
          returnKeyType={returnKeyType || (multiline ? 'default' : 'done')}
          style={[
            styles.input,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              color: colors.ink,
            },
            multiline && styles.multiline,
          ]}
          textAlignVertical={multiline ? 'top' : 'center'}
          value={value}
        />
      </View>
    );
  },
);

export default HealthInput;
