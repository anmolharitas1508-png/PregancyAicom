import React, {useEffect, useRef, useState} from 'react';
import {Keyboard, StyleSheet, Text, View} from 'react-native';
import {Check, CircleCheckBig, Lock, LockKeyhole} from 'lucide-react-native';
import {FormError, InputField, PrimaryButton} from '../components/auth/AuthUI';
import RecoveryLayout from '../components/auth/RecoveryLayout';
import {
  cancelPasswordRecovery,
  completePasswordRecovery,
  getAuthErrorMessage,
} from '../services/authService';
import {
  getPasswordStrength,
  MIN_PASSWORD_LENGTH,
  validateNewPassword,
} from '../utils/validation';
import {useAuth} from '../state/AuthContext';
import {useAppTheme} from '../state/ThemeContext';

const RULES = [
  {
    label: `At least ${MIN_PASSWORD_LENGTH} characters`,
    test: value => value.length >= MIN_PASSWORD_LENGTH,
  },
  {label: 'At least one letter', test: value => /[A-Za-z]/.test(value)},
  {label: 'At least one number', test: value => /\d/.test(value)},
  {label: 'No spaces', test: value => value.length > 0 && !/\s/.test(value)},
];

// Password recovery, step 3: reached only after the OTP screen signed in to
// the account linked to the verified phone (behind AuthContext's recovery
// lock). Sets the new password, then signs out so the user logs in with it.
// Leaving without saving signs the temporary session out.
const NewPasswordScreen = ({navigation}) => {
  const {colors} = useAppTheme();
  const {endPasswordRecovery} = useAuth();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [confirmError, setConfirmError] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const finishedRef = useRef(false);
  const confirmRef = useRef(null);

  // Back button, swipe or app navigation away before saving: end the
  // temporary recovery session without changing anything.
  useEffect(
    () => () => {
      if (!finishedRef.current) {
        cancelPasswordRecovery().finally(endPasswordRecovery);
      }
    },
    [endPasswordRecovery],
  );

  const strength = getPasswordStrength(password);
  const strengthColor = [
    colors.border,
    colors.error,
    '#E8A33D',
    colors.green,
    colors.green,
  ][strength.score];

  const save = async () => {
    if (saving) {
      return;
    }
    const passwordMessage = validateNewPassword(password);
    const confirmMessage = !confirmPassword
      ? 'Confirm your new password.'
      : confirmPassword !== password
      ? 'Passwords do not match.'
      : '';
    setPasswordError(passwordMessage);
    setConfirmError(confirmMessage);
    if (passwordMessage || confirmMessage) {
      return;
    }
    Keyboard.dismiss();
    setSaving(true);
    setFormError('');
    try {
      await completePasswordRecovery(password);
      finishedRef.current = true;
      endPasswordRecovery();
      setDone(true);
    } catch (error) {
      setFormError(
        error?.code === 'auth/weak-password'
          ? 'Choose a stronger password (at least 8 characters with letters and numbers).'
          : getAuthErrorMessage(
              error,
              'Could not update your password. Please try again.',
            ),
      );
    } finally {
      setSaving(false);
    }
  };

  const backToLogin = () =>
    navigation.reset({index: 0, routes: [{name: 'Login'}]});

  if (done) {
    return (
      <RecoveryLayout
        icon={CircleCheckBig}
        contentKey="done"
        title="Password updated!"
        subtitle="Your password has been changed. Sign in with your new password to continue.">
        <View style={[styles.successBox, {backgroundColor: colors.palePink}]}>
          <Check color={colors.green} size={18} strokeWidth={3} />
          <Text style={[styles.successText, {color: colors.ink}]}>
            For your security, you have been signed out on this phone.
          </Text>
        </View>
        <PrimaryButton
          gradient
          title="Back to Login"
          onPress={backToLogin}
          style={styles.primaryButton}
        />
      </RecoveryLayout>
    );
  }

  return (
    <RecoveryLayout
      icon={LockKeyhole}
      contentKey="form"
      title="Create a new password"
      subtitle="Your number is verified. Choose a strong password you haven't used before."
      onBack={() => navigation.goBack()}
      backLabel="Cancel password reset">
      <Text style={[styles.label, {color: colors.ink}]}>New password</Text>
      <InputField
        icon={Lock}
        label="New password"
        passwordToggle
        placeholder="Enter new password"
        autoCapitalize="none"
        autoComplete="new-password"
        autoCorrect={false}
        textContentType="newPassword"
        returnKeyType="next"
        value={password}
        error={passwordError}
        editable={!saving}
        onSubmitEditing={() => confirmRef.current?.focus()}
        onChangeText={value => {
          setPassword(value);
          setPasswordError('');
          setFormError('');
        }}
      />
      {password ? (
        <View style={styles.strength}>
          <View style={styles.strengthBars}>
            {[1, 2, 3, 4].map(level => (
              <View
                key={level}
                style={[
                  styles.strengthBar,
                  {
                    backgroundColor:
                      strength.score >= level ? strengthColor : colors.border,
                  },
                ]}
              />
            ))}
          </View>
          <Text style={[styles.strengthLabel, {color: strengthColor}]}>
            {strength.label}
          </Text>
        </View>
      ) : null}
      <View style={styles.rules}>
        {RULES.map(rule => {
          const met = rule.test(password);
          return (
            <View key={rule.label} style={styles.ruleRow}>
              <View
                style={[
                  styles.ruleDot,
                  {backgroundColor: met ? colors.green : colors.border},
                ]}>
                {met ? <Check color="#FFFFFF" size={10} strokeWidth={3} /> : null}
              </View>
              <Text
                style={[styles.ruleText, {color: met ? colors.ink : colors.muted}]}>
                {rule.label}
              </Text>
            </View>
          );
        })}
      </View>

      <Text style={[styles.label, styles.labelSpaced, {color: colors.ink}]}>
        Confirm password
      </Text>
      <InputField
        ref={confirmRef}
        icon={Lock}
        label="Confirm password"
        passwordToggle
        placeholder="Re-enter new password"
        autoCapitalize="none"
        autoComplete="new-password"
        autoCorrect={false}
        textContentType="newPassword"
        returnKeyType="done"
        value={confirmPassword}
        error={confirmError}
        editable={!saving}
        onSubmitEditing={save}
        onChangeText={value => {
          setConfirmPassword(value);
          setConfirmError('');
          setFormError('');
        }}
      />
      {confirmPassword && !confirmError ? (
        <Text
          style={[
            styles.matchText,
            {color: confirmPassword === password ? colors.green : colors.muted},
          ]}>
          {confirmPassword === password
            ? '✓ Passwords match'
            : 'Passwords do not match yet'}
        </Text>
      ) : null}
      <FormError message={formError} />
      <PrimaryButton
        gradient
        title="Update Password"
        loading={saving}
        onPress={save}
        style={styles.primaryButton}
      />
    </RecoveryLayout>
  );
};

const styles = StyleSheet.create({
  label: {fontSize: 14, fontWeight: '700', marginBottom: 10},
  labelSpaced: {marginTop: 18},
  strength: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  strengthBars: {flex: 1, flexDirection: 'row', gap: 6},
  strengthBar: {borderRadius: 3, flex: 1, height: 6},
  strengthLabel: {fontSize: 12, fontWeight: '800', minWidth: 48, textAlign: 'right'},
  rules: {gap: 6, marginTop: 12},
  ruleRow: {alignItems: 'center', flexDirection: 'row', gap: 8},
  ruleDot: {
    alignItems: 'center',
    borderRadius: 8,
    height: 16,
    justifyContent: 'center',
    width: 16,
  },
  ruleText: {fontSize: 12},
  matchText: {fontSize: 12, fontWeight: '700', marginLeft: 4, marginTop: 6},
  primaryButton: {marginTop: 22},
  successBox: {
    alignItems: 'center',
    borderRadius: 14,
    flexDirection: 'row',
    gap: 10,
    padding: 14,
  },
  successText: {flex: 1, fontSize: 14, lineHeight: 20},
});

export default NewPasswordScreen;
