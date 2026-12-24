import React, {useCallback, useEffect, useRef, useState} from 'react';
import {Keyboard, Pressable, StyleSheet, Text, View} from 'react-native';
import { ArrowRight,BadgeCheck,Phone,ShieldCheck,Smartphone, } from 'lucide-react-native';
import {FormError, InputField, PrimaryButton} from '../components/auth/AuthUI';
import CountryCodePicker from '../components/auth/CountryCodePicker';
import OtpCodeInput, {emptyOtp,OTP_LENGTH,} from '../components/auth/OtpCodeInput';
import RecoveryLayout, {maskPhoneNumber} from '../components/auth/RecoveryLayout';
import {getCurrentUser,linkPhoneToCurrentUser,requestPhoneVerification,} from '../services/authService';
import {getInternationalPhoneNumber,getPhoneAuthErrorMessage,phoneCountries,validatePhoneNumber,} from '../utils/phoneNumbers';
import {useAuth} from '../state/AuthContext';
import {useAppTheme} from '../state/ThemeContext';

const RESEND_SECONDS = 60; 

const linkErrorMessage = error => {
  switch (error?.code) {
    case 'auth/credential-already-in-use':
    case 'auth/account-exists-with-different-credential':
      return 'This mobile number is already linked to another account.';
    case 'auth/provider-already-linked':
      return 'A mobile number is already verified on your account.';
    default:
      return getPhoneAuthErrorMessage(error, 'verify');
  }
};

const VerifyPhoneScreen = ({navigation}) => {
  const {colors} = useAppTheme();
  const {refreshUser, updateBackendUser} = useAuth();
  const [step, setStep] = useState('number');   
  const [country, setCountry] = useState(phoneCountries[0]);
  const [mobileNumber, setMobileNumber] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [verificationId, setVerificationId] = useState('');
  const [digits, setDigits] = useState(emptyOtp);
  const [phoneError, setPhoneError] = useState('');
  const [error, setError] = useState('');
  const [codeError, setCodeError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const busyRef = useRef(false);
  const otpRef = useRef(null);

  useEffect(() => {
    if (countdown <= 0) {
      return undefined;
    }
    const timer = setTimeout(() => setCountdown(value => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const link = useCallback(
    async (id, code) => {
      if (busyRef.current) {
        return;
      }
      if (code.length !== OTP_LENGTH) {
        setError('Enter the complete 6-digit OTP.');
        setCodeError(true);
        return;
      }
      busyRef.current = true;
      Keyboard.dismiss();
      setBusy(true);
      setError('');
      setCodeError(false);
      try {
        const linkedUser = await linkPhoneToCurrentUser(id, code);
  
        updateBackendUser({
          phone_number: linkedUser?.phoneNumber || phoneNumber,
        }).catch(() => {});
        await refreshUser().catch(() => {});
        setStep('done');
      } catch (linkError) {
        const wrongCode = linkError?.code === 'auth/invalid-verification-code';
        setCodeError(
          wrongCode ||
            linkError?.code === 'auth/session-expired' ||
            linkError?.code === 'auth/code-expired',
        );
        setError(linkErrorMessage(linkError));
        if (wrongCode) {
          setDigits(emptyOtp());
          otpRef.current?.focus();
        }
      } finally {
        busyRef.current = false;
        setBusy(false);
      }
    },
    [phoneNumber, refreshUser, updateBackendUser],
  );

  const sendCode = async ({resend = false} = {}) => {
    if (busy) {
      return;
    }
    let number = phoneNumber;
    if (!resend) {
      const validationMessage = validatePhoneNumber(mobileNumber, country);
      if (validationMessage) {
        setPhoneError(validationMessage);
        return;
      }
      number = getInternationalPhoneNumber(mobileNumber, country);
    }
    Keyboard.dismiss();
    setBusy(true);
    setError('');
    setCodeError(false);
    try {
      const result = await requestPhoneVerification(number, {
        forceResend: resend,
        onAutoVerified: code => {
          if (code && code.length === OTP_LENGTH) {
            setDigits(code.split(''));
          }
        },
      });
      setPhoneNumber(number);
      setVerificationId(result.verificationId);
      setDigits(
        result.autoCode && result.autoCode.length === OTP_LENGTH
          ? result.autoCode.split('')
          : emptyOtp(),
      );
      setCountdown(RESEND_SECONDS);
      setStep('code');
    } catch (sendError) {
      setError(getPhoneAuthErrorMessage(sendError, 'send'));
    } finally {
      setBusy(false);
    }
  };

  const goBack = () => {
    if (step === 'code' && !busy) {
      setStep('number');
      setError('');
      setDigits(emptyOtp());
      return;
    }
    navigation.goBack();
  };

  const linkedNumber = getCurrentUser()?.phoneNumber || phoneNumber;

  if (step === 'done') {
    return (
      <RecoveryLayout
        icon={BadgeCheck}
        contentKey="done"
        title="Mobile number verified"
        subtitle={`${maskPhoneNumber(linkedNumber)} is now linked to your account.`}>
        <View style={[styles.infoBox, {backgroundColor: colors.palePink}]}>
          <ShieldCheck color={colors.pink} size={16} />
          <Text style={[styles.infoText, {color: colors.muted}]}>
            If you forget your password, choose “Mobile Number” on the Forgot
            Password screen to reset it with an OTP. You can also sign in with
            this number.
          </Text>
        </View>
        <PrimaryButton
          gradient
          title="Done"
          onPress={() => navigation.goBack()}
          style={styles.primaryButton}
        />
      </RecoveryLayout>
    );
  }

  if (step === 'code') {
    const code = digits.join('');
    return (
      <RecoveryLayout
        icon={Smartphone}
        contentKey="code"
        title="Enter the code"
        subtitle={`We sent a 6-digit code to ${maskPhoneNumber(phoneNumber)}.`}
        onBack={goBack}
        backLabel="Change mobile number">
        <OtpCodeInput
          ref={otpRef}
          digits={digits}
          error={codeError}
          editable={!busy}
          onChange={next => {
            setDigits(next);
            setError('');
            setCodeError(false);
          }}
          onComplete={value => link(verificationId, value)}
        />
        <FormError message={error} />
        <PrimaryButton
          gradient
          title="Verify & Link"
          loading={busy}
          disabled={code.length !== OTP_LENGTH}
          onPress={() => link(verificationId, code)}
          style={styles.primaryButton}
        />
        <View style={styles.resendRow}>
          <Text style={[styles.resendHint, {color: colors.muted}]}>
            Didn't get the code?
          </Text>
          <Pressable
            accessibilityRole="button"
            disabled={countdown > 0 || busy}
            hitSlop={8}
            onPress={() => sendCode({resend: true})}>
            <Text
              style={[
                styles.resendText,
                {color: countdown > 0 || busy ? colors.muted : colors.pink},
              ]}>
              {countdown > 0 ? `Resend in ${countdown}s` : 'Resend OTP'}
            </Text>
          </Pressable>
        </View>
      </RecoveryLayout>
    );
  }

  return (
    <RecoveryLayout
      icon={Smartphone}
      contentKey="number"
      title="Verify your mobile number"
      subtitle="Link your number to your account so you can reset your password with an OTP if you ever forget it."
      onBack={goBack}>
      <Text style={[styles.label, {color: colors.ink}]}>Mobile number</Text>
      <View style={styles.phoneRow}>
        <CountryCodePicker
          country={country}
          onChange={option => {
            setCountry(option);
            setPhoneError('');
          }}
        />
        <InputField
          style={styles.flex}
          icon={Phone}
          label="Mobile number"
          placeholder={
            country.code === 'IN' ? '10-digit mobile number' : 'Mobile number'
          }
          keyboardType="phone-pad"
          autoComplete="tel-national"
          maxLength={15}
          value={mobileNumber}
          error={phoneError}
          editable={!busy}
          returnKeyType="send"
          onSubmitEditing={() => sendCode()}
          onChangeText={value => {
            setMobileNumber(value.replace(/\D/g, ''));
            setPhoneError('');
            setError('');
          }}
        />
      </View>
      <FormError message={error} />
      <PrimaryButton
        gradient
        icon={ArrowRight}
        title="Send OTP"
        loading={busy}
        onPress={() => sendCode()}
        style={styles.primaryButton}
      />
    </RecoveryLayout>
  );
};

const styles = StyleSheet.create({
  flex: {flex: 1},
  label: {fontSize: 14, fontWeight: '700', marginBottom: 10},
  phoneRow: {alignItems: 'flex-start', flexDirection: 'row', gap: 10},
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
  infoBox: {
    alignItems: 'flex-start',
    borderRadius: 14,
    flexDirection: 'row',
    gap: 8,
    padding: 12,
  },
  infoText: {flex: 1, fontSize: 13, lineHeight: 19},
});

export default VerifyPhoneScreen;
