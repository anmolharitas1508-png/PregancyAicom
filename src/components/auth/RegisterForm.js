// Register tab. handleSignup is unchanged from the previous SignupScreen;
// the optional phone number and the terms checkbox are new UI around it.
import React, {useRef, useState} from 'react';
import {Keyboard, Pressable, StyleSheet, Text, View} from 'react-native';
import {Lock, Mail, Phone, User} from 'lucide-react-native';

import {isValidEmail, validateNewPassword} from '../../utils/validation';
import {
  getAuthErrorMessage,
  isNewUser,
  signUpWithEmail,
} from '../../services/authService';
import {
  getInternationalPhoneNumber,
  phoneCountries,
  validatePhoneNumber,
} from '../../utils/phoneNumbers';
import {useAuth} from '../../state/AuthContext';
import {useAppTheme} from '../../state/ThemeContext';
import {
  authStyles,
  Checkbox,
  FormError,
  GoogleButton,
  InputField,
  OrDivider,
  PrimaryButton,
  SwitchPrompt,
} from './AuthUI';
import {useGoogleSignIn} from './useGoogleSignIn';
import CountryCodePicker from './CountryCodePicker';

const RegisterForm = ({navigation, onSwitchToLogin}) => {
  const {colors} = useAppTheme();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  // Optional: national digits only; the country picker adds the code.
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState(phoneCountries[0]);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [touched, setTouched] = useState({});
  const [errors, setErrors] = useState({});
  const [signingUp, setSigningUp] = useState(false);
  const {refreshUser, savePendingPhoneNumber, beginSignup, cancelSignup} =
    useAuth();
  const {googleSigningIn, googleError, handleGoogleLogin} =
    useGoogleSignIn(signingUp, {
      onSignInStart: beginSignup,
      onSignInResult: credential => {
        if (!credential || !isNewUser(credential.user, credential)) {
          cancelSignup();
        }
      },
    });

  const emailRef = useRef(null);
  const phoneRef = useRef(null);
  const passwordRef = useRef(null);
  const confirmRef = useRef(null);

  // Signup Function
  const handleSignup = async () => {
    if (signingUp) {
      return;
    }
    const normalizedEmail = email.trim();
    const nextErrors = {};

    if (!name.trim()) {
      nextErrors.name = 'Enter your name.';
    }

    if (!normalizedEmail) {
      nextErrors.email = 'Enter your email address.';
    } else if (!isValidEmail(normalizedEmail)) {
      nextErrors.email = 'Enter a valid email address.';
    }

    const passwordError = validateNewPassword(password);
    if (passwordError) {
      nextErrors.password = passwordError;
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = 'Confirm your password.';
    } else if (password !== confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    Keyboard.dismiss();
    setSigningUp(true);
    beginSignup();
    try {
      await signUpWithEmail({
        name: name.trim(),
        email: normalizedEmail,
        password,
      });
    } catch (error) {
      cancelSignup();
      setErrors({
        form: getAuthErrorMessage(
          error,
          'Could not create your account. Please try again.',
        ),
      });
      setSigningUp(false);
      return;
    }

    try {
      await refreshUser();
      savePhoneNumber();
    } catch (error) {
      setErrors({
        form: getAuthErrorMessage(
          error,
          'Could not create your account. Please try again.',
        ),
      });
      setSigningUp(false);
    }
  };

  // Optional phone number: saved to the backend profile (PATCH /auth/me)
  // once the email is verified and the backend session exists. Best effort;
  // it can be added later in Profile.
  const savePhoneNumber = () => {
    if (!phone) {
      return;
    }
    savePendingPhoneNumber(getInternationalPhoneNumber(phone, country)).catch(
      () => {},
    );
  };

  // ---------- UI-only checks (handleSignup still validates) ----------
  const live = {
    name: !name.trim() ? 'Enter your name.' : '',
    email: !email.trim()
      ? 'Enter your email address.'
      : !isValidEmail(email.trim())
      ? 'Enter a valid email address.'
      : '',
    phone: phone ? validatePhoneNumber(phone, country) : '',
    password: validateNewPassword(password),
    confirmPassword: !confirmPassword
      ? 'Confirm your password.'
      : password !== confirmPassword
      ? 'Passwords do not match.'
      : '',
  };
  const errorFor = key => errors[key] || (touched[key] ? live[key] : '');
  const canSubmit =
    Object.values(live).every(message => !message) && acceptedTerms;
  const touch = key => () => setTouched(current => ({...current, [key]: true}));
  const change = (key, setter, alsoClear = []) => value => {
    setter(value);
    setErrors(current => {
      const next = {...current, [key]: '', form: ''};
      alsoClear.forEach(other => {
        next[other] = '';
      });
      return next;
    });
  };

  return (
    <View>
      <InputField
        icon={User}
        label="Full name"
        placeholder="Full Name"
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
        returnKeyType="next"
        value={name}
        error={errorFor('name')}
        onBlur={touch('name')}
        onSubmitEditing={() => emailRef.current?.focus()}
        onChangeText={change('name', setName)}
      />
      <InputField
        ref={emailRef}
        style={authStyles.gap}
        icon={Mail}
        label="Email address"
        placeholder="Email Address"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
        value={email}
        error={errorFor('email')}
        onBlur={touch('email')}
        onSubmitEditing={() => phoneRef.current?.focus()}
        onChangeText={change('email', setEmail)}
      />
      <View style={[styles.phoneRow, authStyles.gap]}>
        <CountryCodePicker
          country={country}
          onChange={option => {
            setCountry(option);
            setErrors(current => ({...current, phone: '', form: ''}));
          }}
        />
        <InputField
          ref={phoneRef}
          style={styles.flex}
          icon={Phone}
          label="Phone number, optional"
          placeholder={
            country.code === 'IN'
              ? 'Mobile number (optional)'
              : 'Phone number (optional)'
          }
          keyboardType="phone-pad"
          autoComplete="tel-national"
          textContentType="telephoneNumber"
          maxLength={15}
          returnKeyType="next"
          value={phone}
          error={errorFor('phone')}
          onBlur={touch('phone')}
          onSubmitEditing={() => passwordRef.current?.focus()}
          onChangeText={change('phone', value =>
            setPhone(value.replace(/\D/g, '')),
          )}
        />
      </View>
      <InputField
        ref={passwordRef}
        style={authStyles.gap}
        icon={Lock}
        label="Password"
        placeholder="Password"
        passwordToggle
        autoCapitalize="none"
        autoComplete="password-new"
        textContentType="newPassword"
        returnKeyType="next"
        value={password}
        error={errorFor('password')}
        onBlur={touch('password')}
        onSubmitEditing={() => confirmRef.current?.focus()}
        onChangeText={change('password', setPassword, ['confirmPassword'])}
      />
      <InputField
        ref={confirmRef}
        style={authStyles.gap}
        icon={Lock}
        label="Confirm password"
        placeholder="Confirm Password"
        passwordToggle
        autoCapitalize="none"
        autoComplete="password-new"
        textContentType="newPassword"
        returnKeyType="done"
        value={confirmPassword}
        error={errorFor('confirmPassword')}
        onBlur={touch('confirmPassword')}
        onSubmitEditing={Keyboard.dismiss}
        onChangeText={change('confirmPassword', setConfirmPassword)}
      />

      <View style={styles.terms}>
        <Checkbox
          checked={acceptedTerms}
          onChange={setAcceptedTerms}
          accessibilityLabel="I agree to the Terms and Privacy Policy">
          I agree to the Terms and Privacy Policy
        </Checkbox>
        <View style={styles.legalLinks}>
          <Pressable
            accessibilityRole="link"
            onPress={() => navigation?.navigate('TermsOfService')}>
            <Text style={[authStyles.link, {color: colors.pink}]}>
              Read Terms
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="link"
            onPress={() => navigation?.navigate('PrivacyPolicy')}>
            <Text style={[authStyles.link, {color: colors.pink}]}>
              Read Privacy Policy
            </Text>
          </Pressable>
        </View>
      </View>

      <FormError message={errors.form} />
      <PrimaryButton
        title="Create Account"
        loading={signingUp}
        disabled={!canSubmit || googleSigningIn}
        onPress={handleSignup}
      />

      <OrDivider />
      <GoogleButton
        loading={googleSigningIn}
        disabled={signingUp}
        onPress={handleGoogleLogin}
      />
      <FormError message={googleError} />

      <SwitchPrompt
        text="Already have an account?"
        action="Login"
        onPress={onSwitchToLogin}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  terms: {marginTop: 18, marginBottom: 20},
  legalLinks: {
    flexDirection: 'row',
    gap: 18,
    marginLeft: 36,
    marginTop: 8,
  },
  flex: {flex: 1},
  phoneRow: {flexDirection: 'row', alignItems: 'flex-start', gap: 10},
});

export default RegisterForm;
