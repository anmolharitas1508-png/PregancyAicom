import React, {useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import AppIcon from '../components/AppIcon';
import {usePhoneAuth} from '../state/PhoneAuthContext';
import {useAppTheme} from '../state/ThemeContext';
import {getPhoneAuthErrorMessage} from '../utils/phoneNumbers';

const OTP_LENGTH = 6;
const OTPVerificationScreen = ({navigation}) => {
  const {colors, isDark} = useAppTheme();
  const {
    confirmation,
    phoneNumber,
    requestOtp,
    verifyOtp,
    clearPhoneAuth,
    getRemainingCooldown,
  } = usePhoneAuth();
  const inputRefs = useRef([]);
  const [digits, setDigits] = useState(Array(OTP_LENGTH).fill(''));
  const [countdown, setCountdown] = useState(() =>
    getRemainingCooldown(phoneNumber),
  );
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (countdown <= 0) {
      return undefined;
    }
    const timer = setTimeout(() => setCountdown(getRemainingCooldown(phoneNumber)), 1000);
    return () => clearTimeout(timer);
  }, [countdown, getRemainingCooldown, phoneNumber]);

  const handleOtpChange = (value, index) => {
    const enteredDigits = value.replace(/\D/g, '');
    const nextDigits = [...digits];

    if (enteredDigits.length > 1) {
      const pastedDigits = enteredDigits.slice(0, OTP_LENGTH - index);
      pastedDigits.split('').forEach((digit, offset) => {
        nextDigits[index + offset] = digit;
      });
      setDigits(nextDigits);
      const nextFocus = Math.min(index + pastedDigits.length, OTP_LENGTH - 1);
      inputRefs.current[nextFocus]?.focus();
      setError('');
      return;
    }

    nextDigits[index] = enteredDigits;
    setDigits(nextDigits);
    setError('');
    if (enteredDigits && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleVerify = async () => {
    const code = digits.join('');
    if (code.length !== OTP_LENGTH) {
      setError('Enter the complete 6-digit OTP.');
      return;
    }

    setIsVerifying(true);
    setError('');
    try {
      // Signing in (or creating) the Firebase user triggers the auth state
      // listener, which opens Home for returning users or onboarding for new
      // users. This screen is unmounted at that point, so no navigation here.
      await verifyOtp(code);
      Keyboard.dismiss();
      clearPhoneAuth();
    } catch (verificationError) {
      setError(getPhoneAuthErrorMessage(verificationError, 'verify'));
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    if (countdown > 0 || isResending) {
      return;
    }

    setIsResending(true);
    setError('');
    try {
      await requestOtp(phoneNumber);
      setDigits(Array(OTP_LENGTH).fill(''));
      setCountdown(60);
      inputRefs.current[0]?.focus();
    } catch (resendError) {
      setError(getPhoneAuthErrorMessage(resendError, 'send'));
      setCountdown(getRemainingCooldown(phoneNumber));
    } finally {
      setIsResending(false);
    }
  };

  const handleChangeNumber = () => {
    clearPhoneAuth();
    navigation.goBack();
  };

  return (
    <SafeAreaView
      style={[styles.container, {backgroundColor: colors.background}]}>
      <StatusBar
        backgroundColor={colors.background}
        barStyle={isDark ? 'light-content' : 'dark-content'}
      />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled">
          <View
            style={[
              styles.card,
              {backgroundColor: colors.surface, borderColor: colors.border},
            ]}>
            <View
              style={[
                styles.iconBadge,
                {backgroundColor: colors.palePink},
              ]}>
              <AppIcon name="email" size={28} color={colors.pink} />
            </View>
            <Text style={[styles.title, {color: colors.pink}]}>
              Verify your number
            </Text>
            <Text style={[styles.subtitle, {color: colors.muted}]}>
              Enter the 6-digit code sent to {phoneNumber || 'your mobile number'}.
            </Text>

            <View style={styles.otpRow}>
              {digits.map((digit, index) => (
                <TextInput
                  key={index}
                  ref={element => {
                    inputRefs.current[index] = element;
                  }}
                  accessibilityLabel={`OTP digit ${index + 1}`}
                  style={[
                    styles.otpInput,
                    {
                      backgroundColor: colors.background,
                      borderColor: error ? colors.error : colors.border,
                      color: colors.ink,
                    },
                  ]}
                  keyboardAppearance={isDark ? 'dark' : 'light'}
                  keyboardType="number-pad"
                  textContentType={index === 0 ? 'oneTimeCode' : 'none'}
                  autoComplete={index === 0 ? 'sms-otp' : 'off'}
                  maxLength={OTP_LENGTH}
                  selectTextOnFocus
                  value={digit}
                  onChangeText={value => handleOtpChange(value, index)}
                  onKeyPress={({nativeEvent}) => {
                    if (
                      nativeEvent.key === 'Backspace' &&
                      !digits[index] &&
                      index > 0
                    ) {
                      inputRefs.current[index - 1]?.focus();
                    }
                  }}
                />
              ))}
            </View>

            {error ? (
              <Text
                accessibilityRole="alert"
                style={[styles.errorText, {color: colors.error}]}>
                {error}
              </Text>
            ) : null}

            <TouchableOpacity
              accessibilityRole="button"
              disabled={isVerifying || !confirmation}
              style={[
                styles.primaryButton,
                {backgroundColor: colors.pink},
                (isVerifying || !confirmation) && styles.disabledButton,
              ]}
              onPress={handleVerify}>
              {isVerifying ? (
                <ActivityIndicator color={colors.surface} />
              ) : (
                <Text
                  style={[
                    styles.primaryButtonText,
                    {color: colors.surface},
                  ]}>
                  Verify & Continue
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="button"
              accessibilityState={{disabled: countdown > 0 || isResending}}
              disabled={countdown > 0 || isResending || !phoneNumber}
              style={styles.resendButton}
              onPress={handleResend}>
              {isResending ? (
                <ActivityIndicator color={colors.pink} />
              ) : (
                <Text
                  style={[
                    styles.resendText,
                    {
                      color:
                        countdown > 0 || !phoneNumber
                          ? colors.muted
                          : colors.pink,
                    },
                  ]}>
                  {countdown > 0
                    ? `Resend OTP in ${String(Math.floor(countdown / 60)).padStart(2, '0')}:${String(countdown % 60).padStart(2, '0')}`
                    : 'Resend OTP'}
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="button"
              onPress={handleChangeNumber}
              style={styles.changeNumberButton}>
              <Text
                style={[styles.changeNumberText, {color: colors.ink}]}>
                Change Mobile Number
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: '#FFF7FA',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 24,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 22,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 10,
  },
  iconBadge: {
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: '#FFF0F5',
    borderRadius: 30,
    height: 60,
    justifyContent: 'center',
    marginBottom: 12,
    width: 60,
  },
  title: {
    color: '#D85A7F',
    fontSize: 26,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    color: '#777',
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 26,
    textAlign: 'center',
  },
  otpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 7,
  },
  otpInput: {
    flex: 1,
    height: 54,
    borderWidth: 1,
    borderColor: '#E5D5DB',
    borderRadius: 10,
    backgroundColor: '#FFFBFC',
    color: '#333',
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
  },
  otpInputError: {
    borderColor: '#C62828',
  },
  errorText: {
    color: '#C62828',
    fontSize: 13,
    lineHeight: 18,
    marginTop: 12,
  },
  primaryButton: {
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#D85A7F',
    borderRadius: 14,
    marginTop: 24,
  },
  disabledButton: {
    opacity: 0.6,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  resendButton: {
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  resendText: {
    color: '#D85A7F',
    fontSize: 14,
    fontWeight: '700',
  },
  resendDisabled: {
    color: '#9E9297',
  },
  changeNumberButton: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  changeNumberText: {
    color: '#555',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default OTPVerificationScreen;
