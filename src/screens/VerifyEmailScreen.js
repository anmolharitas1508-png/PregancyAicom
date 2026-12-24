import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  Alert,
  AppState,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  BadgeCheck,
  CircleAlert,
  CircleCheck,
  Inbox,
  LogOut,
  Mail,
  MailCheck,
  PenLine,
  RefreshCw,
} from 'lucide-react-native';
import {
  authStyles,
  InputField,
  PrimaryButton,
} from '../components/auth/AuthUI';
import RecoveryLayout from '../components/auth/RecoveryLayout';
import {
  changeEmailBeforeVerification,
  getAuthErrorMessage,
  getLastVerificationEmail,
  sendVerificationEmail,
  subscribeToVerificationEmails,
} from '../services/authService';
import {useAuth} from '../state/AuthContext';
import {useAppTheme} from '../state/ThemeContext';
import {isValidEmail} from '../utils/validation';
import {resendSecondsLeft} from '../utils/emailVerification';

const STEPS = [
  'Open the email from Pregnancy AI Companion.',
  'Tap the verification link inside it.',
  'Come back here and tap “I’ve Verified My Email”.',
];

const formatCountdown = seconds =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

const resendErrorMessage = error =>
  error?.code === 'auth/too-many-requests'
    ? 'Too many emails were requested. Please wait a few minutes, then try again.'
    : getAuthErrorMessage(
        error,
        'Could not send the verification email. Please try again.',
      );

const changeEmailErrorMessage = error => {
  switch (error?.code) {
    case 'auth/requires-recent-login':
      return 'For your security, log out and log in again, then change your email.';
    case 'auth/email-already-in-use':
      return 'Another account already uses this email. Log in to that account instead.';
    default:
      return getAuthErrorMessage(
        error,
        'Could not change your email. Please try again.',
      );
  }
};
const StatusMessage = ({status, colors}) => {
  if (!status) {
    return null;
  }
  const tone = {
    success: {Icon: CircleCheck, color: colors.green},
    error: {Icon: CircleAlert, color: colors.error},
    info: {Icon: Inbox, color: colors.pink},
  }[status.type];
  const {Icon, color} = tone;
  return (
    <View
      accessibilityLiveRegion="polite"
      accessibilityRole={status.type === 'error' ? 'alert' : 'text'}
      style={[
        styles.status,
        {borderColor: color, backgroundColor: colors.background},
      ]}>
      <Icon color={color} size={18} />
      <Text style={[styles.statusText, {color: colors.ink}]}>
        {status.message}
      </Text>
    </View>
  );
};

const VerifyEmailScreen = () => {
  const {colors} = useAppTheme();
  const {user, profile, confirmEmailVerification, logout} = useAuth();
  const uid = user?.uid;
  const email = user?.email || '';


  const initialRecord = getLastVerificationEmail();
  const [sentAt, setSentAt] = useState(() =>
    Math.max(
      initialRecord?.uid === uid ? initialRecord.sentAt || 0 : 0,
      profile?.uid === uid ? profile?.verificationEmailSentAt || 0 : 0,
    ) || null,
  );
  const [now, setNow] = useState(Date.now());
  const [status, setStatus] = useState(() =>
    initialRecord?.uid === uid && initialRecord.error
      ? {
          type: 'error',
          message:
            'We could not send the verification email. Tap “Resend Verification Email” to try again.',
        }
      : null,
  );
  const [checking, setChecking] = useState(false);
  const [resending, setResending] = useState(false);

  const [changingEmail, setChangingEmail] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newEmailError, setNewEmailError] = useState('');
  const [savingEmail, setSavingEmail] = useState(false);
  const [pendingNewEmail, setPendingNewEmail] = useState('');

  const busyRef = useRef(false);

  useEffect(
    () =>
      subscribeToVerificationEmails(record => {
        if (record.uid !== uid) {
          return;
        }
        if (record.sentAt) {
          setSentAt(record.sentAt);
        } else if (record.error) {
          setStatus({type: 'error', message: resendErrorMessage(record.error)});
        }
      }),
    [uid],
  );

  const secondsLeft = resendSecondsLeft(sentAt, now);
  useEffect(() => {
    if (secondsLeft <= 0) {
      return undefined;
    }
    const timer = setTimeout(() => setNow(Date.now()), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft, now]);

  const endSession = useCallback(async () => {
    try {
      await logout();
    } finally {
      Alert.alert(
        pendingNewEmail ? 'Email updated' : 'Please sign in again',
        pendingNewEmail
          ? `Your email is now ${pendingNewEmail}. Log in with your new email and password.`
          : 'Your session has ended. Please log in again.',
      );
    }
  }, [logout, pendingNewEmail]);

  const checkVerification = useCallback(
    async ({silent = false} = {}) => {
      if (busyRef.current) {
        return;
      }
      busyRef.current = true;
      if (!silent) {
        setChecking(true);
        setStatus(null);
      }
      try {
        const verified = await confirmEmailVerification();
        if (!verified && !silent) {
          setStatus({
            type: 'info',
            message:
              'Your email is not verified yet. Open the link we sent you, then tap the button again.',
          });
        }
      } catch (error) {
        if (error?.sessionEnded) {
          endSession();
          return;
        }
        if (!silent) {
          setStatus({
            type: 'error',
            message: getAuthErrorMessage(
              error,
              'Could not check your verification. Please try again.',
            ),
          });
        }
      } finally {
        busyRef.current = false;
        setChecking(false);
      }
    },
    [confirmEmailVerification, endSession],
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') {
        checkVerification({silent: true});
      }
    });
    return () => subscription.remove();
  }, [checkVerification]);

  const handleResend = async () => {
    if (busyRef.current || resendSecondsLeft(sentAt) > 0) {
      return;
    }
    busyRef.current = true;
    setResending(true);
    setStatus(null);
    try {
      const time = await sendVerificationEmail();
      setSentAt(time);
      setNow(Date.now());
      setStatus({
        type: 'success',
        message: `A new verification link was sent to ${email}.`,
      });
    } catch (error) {
      setStatus({type: 'error', message: resendErrorMessage(error)});
    } finally {
      busyRef.current = false;
      setResending(false);
    }
  };

  const handleChangeEmail = async () => {
    const address = newEmail.trim();
    if (!address) {
      setNewEmailError('Enter your new email address.');
      return;
    }
    if (!isValidEmail(address)) {
      setNewEmailError('Enter a valid email address.');
      return;
    }
    if (address.toLowerCase() === email.toLowerCase()) {
      setNewEmailError('This is already your email address.');
      return;
    }
    if (busyRef.current) {
      return;
    }
    Keyboard.dismiss();
    busyRef.current = true;
    setSavingEmail(true);
    setStatus(null);
    try {
      await changeEmailBeforeVerification(address);
      setPendingNewEmail(address);
      setChangingEmail(false);
      setNewEmail('');
      setStatus({
        type: 'success',
        message: `We sent a verification link to ${address}. Open it to confirm your new email; your account email changes after that.`,
      });
    } catch (error) {
      setNewEmailError(changeEmailErrorMessage(error));
    } finally {
      busyRef.current = false;
      setSavingEmail(false);
    }
  };

  const busy = checking || resending || savingEmail;

  return (
    <RecoveryLayout
      icon={MailCheck}
      title="Verify Your Email"
      subtitle="One last step to keep your account safe. We sent a verification link to:"
      contentKey={changingEmail ? 'change' : 'verify'}
      footer={
        <Pressable
          accessibilityRole="button"
          hitSlop={8}
          disabled={busy}
          onPress={() => logout()}
          style={styles.footerLink}>
          <LogOut color={colors.muted} size={16} />
          <Text style={[styles.footerText, {color: colors.muted}]}>
            Wrong account?{' '}
            <Text style={[authStyles.link, {color: colors.pink}]}>Log out</Text>
          </Text>
        </Pressable>
      }>
      <View
        style={[
          styles.emailChip,
          {backgroundColor: colors.lavender, borderColor: colors.border},
        ]}>
        <Mail color={colors.pink} size={18} />
        <Text
          numberOfLines={1}
          ellipsizeMode="middle"
          style={[styles.emailText, {color: colors.ink}]}>
          {email}
        </Text>
      </View>
      {pendingNewEmail ? (
        <Text style={[styles.pendingEmail, {color: colors.muted}]}>
          Changing to {pendingNewEmail} after you open the link sent there.
        </Text>
      ) : null}

      {changingEmail ? (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, {color: colors.ink}]}>
            Change email address
          </Text>
          <Text style={[styles.body, {color: colors.muted}]}>
            We’ll send a verification link to the new address. Your account
            and details stay the same.
          </Text>
          <InputField
            style={authStyles.gap}
            icon={Mail}
            label="New email address"
            placeholder="New Email Address"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="send"
            autoFocus
            value={newEmail}
            error={newEmailError}
            onSubmitEditing={handleChangeEmail}
            onChangeText={value => {
              setNewEmail(value);
              setNewEmailError('');
            }}
          />
          <PrimaryButton
            style={styles.primary}
            gradient
            title="Send Link to New Email"
            loading={savingEmail}
            disabled={busy || !newEmail.trim()}
            onPress={handleChangeEmail}
          />
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            disabled={savingEmail}
            onPress={() => {
              setChangingEmail(false);
              setNewEmail('');
              setNewEmailError('');
            }}
            style={styles.centerLink}>
            <Text style={[authStyles.link, {color: colors.pink}]}>Cancel</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <View style={styles.section}>
            {STEPS.map((step, index) => (
              <View key={step} style={styles.step}>
                <View
                  style={[styles.stepBadge, {backgroundColor: colors.palePink}]}>
                  <Text style={[styles.stepNumber, {color: colors.pink}]}>
                    {index + 1}
                  </Text>
                </View>
                <Text style={[styles.stepText, {color: colors.ink}]}>
                  {step}
                </Text>
              </View>
            ))}
            <View
              style={[
                styles.tip,
                {backgroundColor: colors.palePink, borderColor: colors.border},
              ]}>
              <Inbox color={colors.pink} size={16} />
              <Text style={[styles.tipText, {color: colors.muted}]}>
                Can’t find it? Check your{' '}
                <Text style={[styles.bold, {color: colors.ink}]}>Spam</Text> or{' '}
                <Text style={[styles.bold, {color: colors.ink}]}>
                  Promotions
                </Text>{' '}
                folder.
              </Text>
            </View>
          </View>

          <StatusMessage status={status} colors={colors} />

          <PrimaryButton
            style={styles.primary}
            gradient
            icon={BadgeCheck}
            title="I’ve Verified My Email"
            loading={checking}
            disabled={busy}
            onPress={() => checkVerification()}
          />

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              secondsLeft > 0
                ? `Resend verification email in ${secondsLeft} seconds`
                : 'Resend Verification Email'
            }
            accessibilityState={{
              disabled: busy || secondsLeft > 0,
              busy: resending,
            }}
            disabled={busy || secondsLeft > 0}
            onPress={handleResend}
            style={({pressed}) => [
              styles.secondary,
              {borderColor: colors.pink, backgroundColor: colors.surface},
              pressed && styles.pressed,
              (busy || secondsLeft > 0) && styles.disabled,
            ]}>
            <RefreshCw color={colors.pink} size={17} />
            <Text style={[styles.secondaryText, {color: colors.pink}]}>
              {resending
                ? 'Sending…'
                : secondsLeft > 0
                ? `Resend in ${formatCountdown(secondsLeft)}`
                : 'Resend Verification Email'}
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            disabled={busy}
            onPress={() => {
              setStatus(null);
              setChangingEmail(true);
            }}
            style={styles.centerLink}>
            <View style={styles.row}>
              <PenLine color={colors.pink} size={15} />
              <Text style={[authStyles.link, {color: colors.pink}]}>
                Change email address
              </Text>
            </View>
          </Pressable>
        </>
      )}
    </RecoveryLayout>
  );
};

const styles = StyleSheet.create({
  emailChip: {
    alignItems: 'center',
    alignSelf: 'center',
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    maxWidth: '100%',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  emailText: {flexShrink: 1, fontSize: 15, fontWeight: '700'},
  pendingEmail: {
    fontSize: 12,
    lineHeight: 17,
    marginTop: 8,
    textAlign: 'center',
  },
  section: {marginTop: 22},
  sectionTitle: {fontSize: 17, fontWeight: '700'},
  body: {fontSize: 14, lineHeight: 20, marginTop: 6},
  step: {alignItems: 'center', flexDirection: 'row', gap: 12, marginBottom: 12},
  stepBadge: {
    alignItems: 'center',
    borderRadius: 14,
    height: 28,
    justifyContent: 'center',
    width: 28,
  },
  stepNumber: {fontSize: 13, fontWeight: '800'},
  stepText: {flex: 1, fontSize: 14, lineHeight: 20},
  tip: {
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  tipText: {flex: 1, fontSize: 13, lineHeight: 18},
  bold: {fontWeight: '700'},
  status: {
    alignItems: 'flex-start',
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  statusText: {flex: 1, fontSize: 13, lineHeight: 19},
  primary: {marginTop: 20},
  secondary: {
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1.5,
    flexDirection: 'row',
    gap: 8,
    height: 52,
    justifyContent: 'center',
    marginTop: 12,
  },
  secondaryText: {fontSize: 15, fontWeight: '700'},
  pressed: {opacity: 0.8, transform: [{scale: 0.98}]},
  disabled: {opacity: 0.5},
  centerLink: {alignSelf: 'center', marginTop: 18},
  row: {alignItems: 'center', flexDirection: 'row', gap: 6},
  footerLink: {
    alignItems: 'center',
    alignSelf: 'center',
    flexDirection: 'row',
    gap: 6,
    marginTop: 22,
  },
  footerText: {fontSize: 14},
});

export default VerifyEmailScreen;
