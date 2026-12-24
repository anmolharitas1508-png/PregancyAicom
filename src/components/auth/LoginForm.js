// Login tab. The auth handlers below are unchanged from the previous
// LoginScreen; only the UI around them is new.
import React, {useRef, useState} from 'react';
import {Keyboard, Pressable, StyleSheet, Text, View} from 'react-native';
import {Lock, Mail, Phone} from 'lucide-react-native';
import auth from '@react-native-firebase/auth';

import {isValidEmail} from '../../utils/validation';
import {
  getInternationalPhoneNumber,
  getPhoneAuthErrorMessage,
  phoneCountries,
  validatePhoneNumber,
} from '../../utils/phoneNumbers';
import {usePhoneAuth} from '../../state/PhoneAuthContext';
import {useAppTheme} from '../../state/ThemeContext';
import {getAuthErrorMessage, signInWithEmail} from '../../services/authService';
import {useGoogleSignIn} from './useGoogleSignIn';
import CountryCodePicker from './CountryCodePicker';
import {
  authColors as c,
  authStyles,
  FormError,
  GoogleButton,
  InputField,
  OrDivider,
  PrimaryButton,
  SwitchPrompt,
} from './AuthUI';

const LoginForm = ({navigation, route, onSwitchToRegister}) => {
  const {colors} = useAppTheme();
  const {requestOtp} = usePhoneAuth();
  const passwordInputRef = useRef(null);

  const [email, setEmail] = useState(route?.params?.email || '');
  const [password, setPassword] = useState('');
  const [emailTouched, setEmailTouched] = useState(false);
  const [loginMethod, setLoginMethod] = useState('email');
  const [errors, setErrors] = useState({});
  const [mobileNumber, setMobileNumber] = useState('');
  const [country, setCountry] = useState(phoneCountries[0]);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [phoneError, setPhoneError] = useState('');

  // =====================================
  // MOBILE NUMBER OTP LOGIN
  // =====================================

  const handleSendOtp = async () => {
    const digits = mobileNumber.replace(/\D/g, '');

    const validationMessage = validatePhoneNumber(digits, country);

    setPhoneError(validationMessage);

    if (validationMessage) {
      return;
    }

    setSendingOtp(true);

    try {
      await requestOtp(getInternationalPhoneNumber(digits, country));

      navigation.navigate('OTPVerification');
    } catch (error) {
      setPhoneError(getPhoneAuthErrorMessage(error, 'send'));
    } finally {
      setSendingOtp(false);
    }
  };

  // =====================================
  // EMAIL PASSWORD LOGIN + FIREBASE TOKEN
  // =====================================

  const handleLogin = async () => {
    if (signingIn) {
      return;
    }

    const normalizedEmail = email.trim();

    const nextErrors = {};

    if (!normalizedEmail) {
      nextErrors.email = 'Enter your email address.';
    } else if (!isValidEmail(normalizedEmail)) {
      nextErrors.email = 'Enter a valid email address.';
    }

    if (!password) {
      nextErrors.password = 'Enter your password.';
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    Keyboard.dismiss();

    setSigningIn(true);

    try {
      // STEP 1: Firebase Email Login

      await signInWithEmail({
        email: normalizedEmail,
        password,
      });

      // STEP 2: Get Firebase Current User

      const user = auth().currentUser;

      if (!user) {
        throw new Error('User not found after login');
      }

      // STEP 3: Generate Firebase ID Token

      const firebaseToken = await user.getIdToken();

      // STEP 4: Token Successfully Generated

      console.log('Firebase Token Generated Successfully');

      console.log('Firebase Login Successful');

      // Token is ready to send to your backend API.
      // Do not print the actual token in production.
    } catch (error) {
      console.log('Login Error:', error);

      setErrors({
        form: getAuthErrorMessage(error, 'Could not log in. Please try again.'),
      });
    } finally {
      setSigningIn(false);
    }
  };

  const {googleSigningIn, googleError, handleGoogleLogin} =
    useGoogleSignIn(signingIn);

  const switchLoginMethod = method => {
    Keyboard.dismiss();

    setLoginMethod(method);

    setErrors({});

    setPhoneError('');
  };

  // ---------- UI-only checks (the handlers above still validate) ----------
  const emailValid = isValidEmail(email.trim());
  const emailError =
    errors.email ||
    (emailTouched && email.trim() && !emailValid
      ? 'Enter a valid email address.'
      : '');
  const canLogin = emailValid && password.length > 0;
  const canSendOtp = mobileNumber.replace(/\D/g, '').length > 0;

  const googleSection = (
    <>
      <OrDivider />
      <GoogleButton
        loading={googleSigningIn}
        disabled={signingIn}
        onPress={handleGoogleLogin}
      />
      <FormError message={googleError} />
    </>
  );

  return (
    <View>
      {loginMethod === 'phone' ? (
        <>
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
              returnKeyType="done"
              onSubmitEditing={handleSendOtp}
              onChangeText={value => {
                setMobileNumber(value.replace(/\D/g, ''));
                setPhoneError('');
              }}
            />
          </View>

          <PrimaryButton
            style={styles.submit}
            title="Send OTP"
            loading={sendingOtp}
            disabled={!canSendOtp}
            onPress={handleSendOtp}
          />
          <Text style={[styles.note, {color: colors.muted}]}>
            We’ll send a verification code by SMS. Message and data rates may
            apply.
          </Text>
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => switchLoginMethod('email')}
            style={styles.methodToggle}>
            <Text style={[authStyles.link, {color: colors.pink}]}>
              Login with Email
            </Text>
          </Pressable>
        </>
      ) : (
        <>
          <InputField
            icon={Mail}
            label="Email address"
            placeholder="Email Address"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="next"
            value={email}
            error={emailError}
            onBlur={() => setEmailTouched(true)}
            onSubmitEditing={() => passwordInputRef.current?.focus()}
            onChangeText={value => {
              setEmail(value);
              setErrors(current => ({...current, email: '', form: ''}));
            }}
          />
          <InputField
            ref={passwordInputRef}
            style={authStyles.gap}
            icon={Lock}
            label="Password"
            placeholder="Password"
            passwordToggle
            autoCapitalize="none"
            autoComplete="password"
            textContentType="password"
            returnKeyType="done"
            value={password}
            error={errors.password}
            onSubmitEditing={canLogin ? handleLogin : Keyboard.dismiss}
            onChangeText={value => {
              setPassword(value);
              setErrors(current => ({...current, password: '', form: ''}));
            }}
          />

          <Pressable
            accessibilityRole="link"
            hitSlop={8}
            onPress={() => navigation.navigate('ForgotPassword', {email})}
            style={styles.forgot}>
            <Text style={[authStyles.link, {color: colors.pink}]}>
              Forgot Password?
            </Text>
          </Pressable>

          <FormError message={errors.form} />
          <PrimaryButton
            title="Login"
            loading={signingIn}
            disabled={!canLogin || googleSigningIn}
            onPress={handleLogin}
          />

          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => switchLoginMethod('phone')}
            style={styles.methodToggle}>
            <Text style={[authStyles.link, {color: colors.pink}]}>
              Login with Mobile Number
            </Text>
          </Pressable>

          {googleSection}
        </>
      )}

      <SwitchPrompt
        text="Don't have an account?"
        action="Sign Up"
        onPress={onSwitchToRegister}
      />

    </View>
  );
};

const styles = StyleSheet.create({
  flex: {flex: 1},
  phoneRow: {flexDirection: 'row', alignItems: 'flex-start', gap: 10},
  forgot: {alignSelf: 'flex-end', marginTop: 12, marginBottom: 20},
  submit: {marginTop: 20},
  note: {
    color: c.subtle,
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
    marginTop: 12,
  },
  methodToggle: {alignSelf: 'center', marginTop: 16},
});

export default LoginForm;
