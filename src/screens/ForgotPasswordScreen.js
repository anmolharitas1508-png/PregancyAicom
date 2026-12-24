import React, {useEffect, useState} from 'react';
import {Keyboard, Pressable, StyleSheet, Text, View} from 'react-native';
import {
  ArrowRight,
  KeyRound,
  Mail,
  MailCheck,
  Phone,
  ShieldCheck,
} from 'lucide-react-native';
import {
  FormError,
  InputField,
  PrimaryButton,
  SwitchPrompt,
  TabSwitcher,
} from '../components/auth/AuthUI';
import CountryCodePicker from '../components/auth/CountryCodePicker';
import RecoveryLayout from '../components/auth/RecoveryLayout';
import {isValidEmail} from '../utils/validation';
import {
  getInternationalPhoneNumber,
  getPhoneAuthErrorMessage,
  phoneCountries,
  validatePhoneNumber,
} from '../utils/phoneNumbers';
import {
  getAuthErrorMessage,
  requestPhoneVerification,
  sendPasswordReset,
} from '../services/authService';
import {useAppTheme} from '../state/ThemeContext';

// Seconds before the reset email can be sent again.
const RESEND_DELAY = 30;

const METHODS = [
  {value: 'email', label: 'Email'},
  {value: 'phone', label: 'Mobile Number'},
];

const ForgotPasswordScreen = ({navigation, route}) => {
  const {colors} = useAppTheme();
  const [method, setMethod] = useState('email');

  // Email recovery
  const [email, setEmail] = useState(route.params?.email ?? '');
  const [emailError, setEmailError] = useState('');
  const [sentTo, setSentTo] = useState('');
  const [cooldown, setCooldown] = useState(0);

  // Mobile recovery
  const [country, setCountry] = useState(phoneCountries[0]); // India, +91
  const [mobileNumber, setMobileNumber] = useState('');
  const [phoneError, setPhoneError] = useState('');

  const [formError, setFormError] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) {
      return undefined;
    }
    const timer = setTimeout(() => setCooldown(value => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const goBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('Login');
    }
  };

  const switchMethod = next => {
    if (sending) {
      return;
    }
    Keyboard.dismiss();
    setMethod(next);
    setFormError('');
    setEmailError('');
    setPhoneError('');
  };

  // ---------- Email ----------
  const sendEmailLink = async address => {
    if (sending) {
      return;
    }
    Keyboard.dismiss();
    setSending(true);
    setFormError('');
    try {
      await sendPasswordReset(address);
      setSentTo(address);
      setCooldown(RESEND_DELAY);
    } catch (error) {
      if (error?.code === 'auth/user-not-found') {
        // Same screen as success: never reveal whether the email exists.
        setSentTo(address);
        setCooldown(RESEND_DELAY);
      } else {
        setFormError(
          getAuthErrorMessage(
            error,
            'Could not send the reset email. Please try again.',
          ),
        );
      }
    } finally {
      setSending(false);
    }
  };

  const handleEmailSubmit = () => {
    const normalizedEmail = email.trim();
    if (!normalizedEmail) {
      setEmailError('Enter your email address to continue.');
      return;
    }
    if (!isValidEmail(normalizedEmail)) {
      setEmailError('Enter a valid email address.');
      return;
    }
    sendEmailLink(normalizedEmail);
  };

  // ---------- Mobile ----------
  // Sends the SMS without signing in. Whether the number belongs to a
  // password account is checked only after the OTP proves ownership.
  const handleSendOtp = async () => {
    if (sending) {
      return;
    }
    const validationMessage = validatePhoneNumber(mobileNumber, country);
    if (validationMessage) {
      setPhoneError(validationMessage);
      return;
    }
    const phoneNumber = getInternationalPhoneNumber(mobileNumber, country);
    Keyboard.dismiss();
    setSending(true);
    setFormError('');
    try {
      const {verificationId, autoCode} = await requestPhoneVerification(
        phoneNumber,
      );
      navigation.navigate('ResetPasswordOtp', {
        phoneNumber,
        verificationId,
        autoCode,
      });
    } catch (error) {
      setFormError(getPhoneAuthErrorMessage(error, 'send'));
    } finally {
      setSending(false);
    }
  };

  const emailSent = method === 'email' && Boolean(sentTo);

  const renderEmailForm = () => (
    <>
      <Text style={[styles.label, {color: colors.ink}]}>
        Registered email address
      </Text>
      <InputField
        icon={Mail}
        label="Registered email address"
        error={emailError}
        placeholder="you@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
        returnKeyType="send"
        value={email}
        editable={!sending}
        onSubmitEditing={handleEmailSubmit}
        onChangeText={value => {
          setEmail(value);
          setEmailError('');
          setFormError('');
        }}
      />
      <FormError message={formError} />
      <PrimaryButton
        gradient
        icon={ArrowRight}
        title="Send Reset Link"
        loading={sending}
        onPress={handleEmailSubmit}
        style={styles.primaryButton}
      />
      <View style={styles.noteRow}>
        <ShieldCheck color={colors.green} size={15} />
        <Text style={[styles.noteText, {color: colors.muted}]}>
          The link is sent only to this email address.
        </Text>
      </View>
    </>
  );

  const renderEmailSent = () => (
    <>
      <View style={[styles.sentEmail, {backgroundColor: colors.palePink}]}>
        <Mail color={colors.pink} size={18} />
        <Text numberOfLines={1} style={[styles.sentEmailText, {color: colors.ink}]}>
          {sentTo}
        </Text>
      </View>
      {[
        'Open the email from PregnancyAico.',
        'Tap the reset link and choose a new password.',
        'Come back and sign in with your new password.',
      ].map((text, index) => (
        <View key={text} style={styles.stepRow}>
          <View style={[styles.stepNumber, {backgroundColor: colors.palePink}]}>
            <Text style={[styles.stepNumberText, {color: colors.pink}]}>
              {index + 1}
            </Text>
          </View>
          <Text style={[styles.stepText, {color: colors.ink}]}>{text}</Text>
        </View>
      ))}
      <Text style={[styles.hint, {color: colors.muted}]}>
        Can't find it? Check your spam or promotions folder.
      </Text>
      <FormError message={formError} />
      <PrimaryButton
        gradient
        title="Back to Login"
        onPress={goBack}
        style={styles.primaryButton}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityState={{disabled: cooldown > 0 || sending}}
        disabled={cooldown > 0 || sending}
        hitSlop={6}
        onPress={() => sendEmailLink(sentTo)}
        style={styles.textButton}>
        <Text
          style={[
            styles.textButtonLabel,
            {color: cooldown > 0 || sending ? colors.muted : colors.pink},
          ]}>
          {sending
            ? 'Sending…'
            : cooldown > 0
            ? `Resend link in ${cooldown}s`
            : 'Resend link'}
        </Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        hitSlop={6}
        onPress={() => {
          setSentTo('');
          setFormError('');
          setCooldown(0);
        }}
        style={styles.textButtonSmall}>
        <Text style={[styles.smallLink, {color: colors.muted}]}>
          Use a different email
        </Text>
      </Pressable>
    </>
  );

  const renderPhoneForm = () => (
    <>
      <Text style={[styles.label, {color: colors.ink}]}>
        Registered mobile number
      </Text>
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
          label="Registered mobile number"
          placeholder={
            country.code === 'IN' ? '10-digit mobile number' : 'Mobile number'
          }
          keyboardType="phone-pad"
          autoComplete="tel-national"
          maxLength={15}
          value={mobileNumber}
          error={phoneError}
          editable={!sending}
          returnKeyType="send"
          onSubmitEditing={handleSendOtp}
          onChangeText={value => {
            setMobileNumber(value.replace(/\D/g, ''));
            setPhoneError('');
            setFormError('');
          }}
        />
      </View>
      <FormError message={formError} />
      <PrimaryButton
        gradient
        icon={ArrowRight}
        title="Send OTP"
        loading={sending}
        onPress={handleSendOtp}
        style={styles.primaryButton}
      />
      <View style={[styles.infoBox, {backgroundColor: colors.palePink}]}>
        <ShieldCheck color={colors.pink} size={16} />
        <Text style={[styles.infoText, {color: colors.muted}]}>
          Works when this number is verified in your profile. We'll check it's
          you with a one-time code before you set a new password.
        </Text>
      </View>
    </>
  );

  return (
    <RecoveryLayout
      icon={emailSent ? MailCheck : KeyRound}
      contentKey={emailSent ? 'sent' : method}
      title={emailSent ? 'Check your email' : 'Forgot your password?'}
      subtitle={
        emailSent
          ? 'If an account exists for this email, we have sent a link to reset your password.'
          : method === 'email'
          ? "No worries! Enter your registered email and we'll send you a reset link."
          : "No worries! Enter your registered mobile number and we'll send you an OTP."
      }
      onBack={goBack}
      backLabel="Back to login"
      footer={
        emailSent ? null : (
          <SwitchPrompt
            text="Remember your password?"
            action="Back to Login"
            onPress={goBack}
          />
        )
      }>
      {emailSent ? null : (
        <View style={styles.tabs}>
          <TabSwitcher tabs={METHODS} value={method} onChange={switchMethod} />
        </View>
      )}
      {method === 'email'
        ? emailSent
          ? renderEmailSent()
          : renderEmailForm()
        : renderPhoneForm()}
    </RecoveryLayout>
  );
};

const styles = StyleSheet.create({
  flex: {flex: 1},
  tabs: {marginBottom: 20},
  label: {fontSize: 14, fontWeight: '700', marginBottom: 10},
  phoneRow: {alignItems: 'flex-start', flexDirection: 'row', gap: 10},
  primaryButton: {marginTop: 20},
  noteRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
    justifyContent: 'center',
    marginTop: 16,
  },
  noteText: {fontSize: 12},
  infoBox: {
    alignItems: 'flex-start',
    borderRadius: 14,
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
    padding: 12,
  },
  infoText: {flex: 1, fontSize: 12, lineHeight: 18},
  sentEmail: {
    alignItems: 'center',
    borderRadius: 14,
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  sentEmailText: {flex: 1, fontSize: 15, fontWeight: '700'},
  stepRow: {alignItems: 'center', flexDirection: 'row', marginBottom: 12},
  stepNumber: {
    alignItems: 'center',
    borderRadius: 13,
    height: 26,
    justifyContent: 'center',
    marginRight: 12,
    width: 26,
  },
  stepNumberText: {fontSize: 13, fontWeight: '800'},
  stepText: {flex: 1, fontSize: 14, lineHeight: 20},
  hint: {fontSize: 12, lineHeight: 18, marginTop: 4},
  textButton: {alignItems: 'center', marginTop: 16, paddingVertical: 6},
  textButtonLabel: {fontSize: 15, fontWeight: '700'},
  textButtonSmall: {alignItems: 'center', marginTop: 4, paddingVertical: 6},
  smallLink: {fontSize: 13, fontWeight: '600'},
});

export default ForgotPasswordScreen;
