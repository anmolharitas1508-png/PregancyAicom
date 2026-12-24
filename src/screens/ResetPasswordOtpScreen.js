import React, {useCallback, useEffect, useRef, useState} from 'react';
import {Keyboard, Pressable, StyleSheet, Text, View} from 'react-native';
import {MessageSquareLock, ShieldCheck} from 'lucide-react-native';
import {FormError, PrimaryButton} from '../components/auth/AuthUI';
import OtpCodeInput, {
  emptyOtp,
  OTP_LENGTH,
} from '../components/auth/OtpCodeInput';
import RecoveryLayout, {maskPhoneNumber} from '../components/auth/RecoveryLayout';
import {
  getAuthErrorMessage,
  requestPhoneVerification,
  signInForPasswordRecovery,
} from '../services/authService';
import {getPhoneAuthErrorMessage} from '../utils/phoneNumbers';
import {useAuth} from '../state/AuthContext';
import {useAppTheme} from '../state/ThemeContext';

const RESEND_SECONDS = 60;

const formatCountdown = seconds =>
  `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(
    seconds % 60,
  ).padStart(2, '0')}`;


const ResetPasswordOtpScreen = ({navigation, route}) => {
  const {colors} = useAppTheme();
  const {beginPasswordRecovery, endPasswordRecovery} = useAuth();
  const phoneNumber = route.params?.phoneNumber || '';
  const [verificationId, setVerificationId] = useState(
    route.params?.verificationId || '',
  );
  const [digits, setDigits] = useState(() => {
    const autoCode = route.params?.autoCode;
    return autoCode && autoCode.length === OTP_LENGTH
      ? autoCode.split('')
      : emptyOtp();
  });
  const [countdown, setCountdown] = useState(RESEND_SECONDS);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [codeError, setCodeError] = useState(false);
  const otpRef = useRef(null);
  const verifyingRef = useRef(false);

  useEffect(() => {
    if (countdown <= 0) {
      return undefined;
    }
    const timer = setTimeout(() => setCountdown(value => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const verify = useCallback(
    async code => {
      if (verifyingRef.current) {
        return;
      }
      if (code.length !== OTP_LENGTH) {
        setError('Enter the complete 6-digit OTP.');
        setCodeError(true);
        return;
      }
      verifyingRef.current = true;
      Keyboard.dismiss();
      setVerifying(true);
      setError('');
      setCodeError(false);
      beginPasswordRecovery();
      try {
        await signInForPasswordRecovery(verificationId, code);
        
        navigation.replace('NewPassword', {phoneNumber});
      } catch (verifyError) {
        endPasswordRecovery();
        const wrongCode =
          verifyError?.code === 'auth/invalid-verification-code' ||
          verifyError?.code === 'auth/missing-verification-code';
        const expired =
          verifyError?.code === 'auth/session-expired' ||
          verifyError?.code === 'auth/code-expired';
        setCodeError(wrongCode || expired);
        setError(
          verifyError?.code === 'auth/recovery-unavailable'
            ? getAuthErrorMessage(verifyError)
            : getPhoneAuthErrorMessage(verifyError, 'verify'),
        );
        if (wrongCode) {
          setDigits(emptyOtp());
          otpRef.current?.focus();
        }
      } finally {
        verifyingRef.current = false;
        setVerifying(false);
      }
    },
    [
      beginPasswordRecovery,
      endPasswordRecovery,
      navigation,
      phoneNumber,
      verificationId,
    ],
  );

   useEffect(() => {
    const autoCode = route.params?.autoCode;
    if (autoCode && autoCode.length === OTP_LENGTH) {
      verify(autoCode);
    }
      }, []);

  const resend = async () => {
    if (countdown > 0 || resending || verifying) {
      return;
    }
    setResending(true);
    setError('');
    setCodeError(false);
    try {
      const result = await requestPhoneVerification(phoneNumber, {
        forceResend: true,
        onAutoVerified: code => {
          if (code && code.length === OTP_LENGTH) {
            setDigits(code.split(''));
            verify(code);
          }
        },
      });
      setVerificationId(result.verificationId);
      setDigits(
        result.autoCode && result.autoCode.length === OTP_LENGTH
          ? result.autoCode.split('')
          : emptyOtp(),
      );
      setCountdown(RESEND_SECONDS);
      otpRef.current?.focus();
    } catch (resendError) {
      setError(getPhoneAuthErrorMessage(resendError, 'send'));
    } finally {
      setResending(false);
    }
  };

  const code = digits.join('');

  return (
    <RecoveryLayout
      icon={MessageSquareLock}
      title="Verify it's you"
      subtitle={`Enter the 6-digit code we sent to ${
        maskPhoneNumber(phoneNumber) || 'your mobile number'
      }.`}
      onBack={() => navigation.goBack()}
      backLabel="Change mobile number">
      <OtpCodeInput
        ref={otpRef}
        digits={digits}
        error={codeError}
        editable={!verifying}
        onChange={next => {
          setDigits(next);
          setError('');
          setCodeError(false);
        }}
        onComplete={verify}
      />
      <FormError message={error} />
      <PrimaryButton
        gradient
        title="Verify OTP"
        loading={verifying}
        disabled={code.length !== OTP_LENGTH}
        onPress={() => verify(code)}
        style={styles.primaryButton}
      />
      <View style={styles.resendRow}>
        <Text style={[styles.resendHint, {color: colors.muted}]}>
          Didn't get the code?
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{disabled: countdown > 0 || resending || verifying}}
          disabled={countdown > 0 || resending || verifying}
          hitSlop={8}
          onPress={resend}>
          <Text
            style={[
              styles.resendText,
              {
                color:
                  countdown > 0 || resending ? colors.muted : colors.pink,
              },
            ]}>
            {resending
              ? 'Sending…'
              : countdown > 0
              ? `Resend in ${formatCountdown(countdown)}`
              : 'Resend OTP'}
          </Text>
        </Pressable>
      </View>
      <View style={styles.noteRow}>
        <ShieldCheck color={colors.green} size={15} />
        <Text style={[styles.noteText, {color: colors.muted}]}>
          Never share this code with anyone.
        </Text>
      </View>
    </RecoveryLayout>
  );
};

const styles = StyleSheet.create({
  primaryButton: {marginTop: 22},
  resendRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
    justifyContent: 'center',
    marginTop: 18,
  },
  resendHint: {fontSize: 14},
  resendText: {fontSize: 14, fontWeight: '800'},
  noteRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
    justifyContent: 'center',
    marginTop: 14,
  },
  noteText: {fontSize: 12},
});

export default ResetPasswordOtpScreen;
