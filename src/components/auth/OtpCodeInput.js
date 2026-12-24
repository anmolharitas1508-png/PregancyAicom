// Six separate digit boxes for an SMS code: focuses the first box, moves to
// the next box as each digit is typed, goes back on Backspace, and accepts a
// pasted or auto-filled code. The code lives only in component state.
import React, {forwardRef, useImperativeHandle, useRef} from 'react';
import {StyleSheet, TextInput, View} from 'react-native';
import {useAppTheme} from '../../state/ThemeContext';

export const OTP_LENGTH = 6;

export const emptyOtp = () => Array(OTP_LENGTH).fill('');

const OtpCodeInput = forwardRef(
  ({digits, onChange, onComplete, error = false, editable = true, autoFocus = true}, ref) => {
    const {colors, isDark} = useAppTheme();
    const inputRefs = useRef([]);

    useImperativeHandle(ref, () => ({
      focus: () => inputRefs.current[0]?.focus(),
    }));

    const update = nextDigits => {
      onChange(nextDigits);
      if (nextDigits.every(Boolean)) {
        onComplete?.(nextDigits.join(''));
      }
    };

    const handleChange = (value, index) => {
      const entered = value.replace(/\D/g, '');
      const next = [...digits];
      if (entered.length > 1) {
        // Paste or SMS auto-fill: spread the digits from this box onwards.
        const pasted = entered.slice(0, OTP_LENGTH - index).split('');
        pasted.forEach((digit, offset) => {
          next[index + offset] = digit;
        });
        const focusIndex = Math.min(index + pasted.length, OTP_LENGTH - 1);
        inputRefs.current[focusIndex]?.focus();
        update(next);
        return;
      }
      next[index] = entered;
      if (entered && index < OTP_LENGTH - 1) {
        inputRefs.current[index + 1]?.focus();
      }
      update(next);
    };

    return (
      <View style={styles.row}>
        {digits.map((digit, index) => {
          const filled = Boolean(digit);
          return (
            <TextInput
              key={index}
              ref={element => {
                inputRefs.current[index] = element;
              }}
              accessibilityLabel={`OTP digit ${index + 1} of ${OTP_LENGTH}`}
              autoComplete={index === 0 ? 'sms-otp' : 'off'}
              autoFocus={autoFocus && index === 0}
              caretHidden
              editable={editable}
              keyboardAppearance={isDark ? 'dark' : 'light'}
              keyboardType="number-pad"
              maxLength={index === 0 ? OTP_LENGTH : 1}
              selectTextOnFocus
              selectionColor={colors.pink}
              textContentType={index === 0 ? 'oneTimeCode' : 'none'}
              value={digit}
              onChangeText={value => handleChange(value, index)}
              onKeyPress={({nativeEvent}) => {
                if (nativeEvent.key === 'Backspace' && !digits[index] && index > 0) {
                  const next = [...digits];
                  next[index - 1] = '';
                  onChange(next);
                  inputRefs.current[index - 1]?.focus();
                }
              }}
              style={[
                styles.box,
                {
                  backgroundColor: filled ? colors.palePink : colors.surface,
                  borderColor: error
                    ? colors.error
                    : filled
                    ? colors.pink
                    : colors.border,
                  color: colors.ink,
                },
              ]}
            />
          );
        })}
      </View>
    );
  },
);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'space-between',
  },
  box: {
    borderRadius: 14,
    borderWidth: 1.5,
    flex: 1,
    fontSize: 22,
    fontWeight: '800',
    height: 58,
    maxWidth: 56,
    padding: 0,
    textAlign: 'center',
  },
});

export default OtpCodeInput;
