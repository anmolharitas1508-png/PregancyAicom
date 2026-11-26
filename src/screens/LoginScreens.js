import React, {useRef, useState} from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Image,
  useWindowDimensions,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Apple} from 'lucide-react-native';
import {isValidEmail} from '../utils/validation';
import {
  getCountryFlag,
  getInternationalPhoneNumber,
  getPhoneAuthErrorMessage,
  phoneCountries,
  validatePhoneNumber,
} from '../utils/phoneNumbers';
import {useHealthData} from '../state/HealthDataContext';
import {usePhoneAuth} from '../state/PhoneAuthContext';
// import LoginNewScreen from './LoginNewScreen';

const LoginScreen = ({navigation, route}) => {
  const {healthData} = useHealthData();
  const {requestOtp} = usePhoneAuth();
  const {height, width} = useWindowDimensions();
  const compactLayout = height < 760;
  const narrowLayout = width < 360;
  const passwordInputRef = useRef(null);
  const [email, setEmail] = useState(route.params?.email || '');
  const [password, setPassword] = useState('');
  const [loginMethod, setLoginMethod] = useState('email');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [mobileNumber, setMobileNumber] = useState('');
  const [country, setCountry] = useState(phoneCountries[0]);
  const [countryPickerVisible, setCountryPickerVisible] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [phoneError, setPhoneError] = useState('');
  const [socialLoginProvider, setSocialLoginProvider] = useState(null);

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

  const handleLogin = () => {
    const normalizedEmail = email.trim();
    const nextErrors = {};

    if (!normalizedEmail) {
      nextErrors.email = 'Enter your email address.';
    } else if (!isValidEmail(normalizedEmail)) {
      nextErrors.email = 'Enter a valid email address.';
    }

    if (!password.trim()) {
      nextErrors.password = 'Enter your password.';
    } else if (password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.';
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    const userType = route.params?.userType || healthData.userType || 'ttc';
    const params = {
      userType,
      name: healthData.displayName,
      email: normalizedEmail,
      termsAccepted: healthData.termsAccepted,
      healthDataConsent: healthData.healthDataConsent,
    };

    navigation.replace('Home', params);
  };

  const showSocialLoginNotice = provider => {
    setSocialLoginProvider(provider);
  };

  const switchLoginMethod = method => {
    Keyboard.dismiss();
    setLoginMethod(method);
    setErrors({});
    setPhoneError('');
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboardAvoiding}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>

        <ScrollView
          contentContainerStyle={[
            styles.scrollContainer,
            compactLayout && styles.compactScrollContainer,
            narrowLayout && styles.narrowScrollContainer,
          ]}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>

          <View style={[styles.header, compactLayout && styles.compactHeader]}>
            {/* <LoginNewScreen /> */}
          <Image
            source={require('../assets/images/ic_launcher_round.png')}
            style={[styles.logo, compactLayout && styles.compactLogo]}
          />
          <Text style={styles.title}>
              Welcome Back!
            </Text>

            <Text style={styles.subtitle}>
              Your pregnancy journey companion
            </Text>
          </View>
          <View
            style={[
              styles.card,
              compactLayout && styles.compactCard,
              narrowLayout && styles.narrowCard,
            ]}>
            {loginMethod === 'phone' ? (
              <>
                <Text style={styles.label}>Mobile Number</Text>
                <View style={styles.phoneInputRow}>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={`${country.name} country code ${country.dialCode}`}
                    style={styles.countrySelector}
                    onPress={() => setCountryPickerVisible(true)}>
                    <Text style={styles.countrySelectorText}>
                      {getCountryFlag(country.code)} {country.dialCode}⌄
                    </Text>
                  </TouchableOpacity>
                  <TextInput
                    style={[
                      styles.phoneInput,
                      phoneError && styles.inputError,
                    ]}
                    placeholder={
                      country.code === 'IN'
                        ? '10-digit mobile number'
                        : 'Mobile number'
                    }
                    placeholderTextColor="#999"
                    keyboardType="phone-pad"
                    autoComplete="tel-national"
                    maxLength={15}
                    value={mobileNumber}
                    onSubmitEditing={handleSendOtp}
                    onChangeText={value => {
                      setMobileNumber(value.replace(/\D/g, ''));
                      setPhoneError('');
                    }}
                  />
                </View>
                {phoneError ? (
                  <Text accessibilityRole="alert" style={styles.errorText}>
                    {phoneError}
                  </Text>
                ) : null}
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityState={{disabled: sendingOtp}}
                  disabled={sendingOtp}
                  style={[
                    styles.loginButton,
                    compactLayout && styles.compactLoginButton,
                    sendingOtp && styles.disabledButton,
                  ]}
                  onPress={handleSendOtp}>
                  {sendingOtp ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.loginButtonText}>Send OTP</Text>
                  )}
                </TouchableOpacity>
                <Text style={styles.phoneConsent}>
                  We’ll send a verification code by SMS. Message and data rates
                  may apply.
                </Text>
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={() => switchLoginMethod('email')}
                  style={styles.loginMethodToggle}>
                  <Text style={styles.loginMethodToggleText}>
                    Login with Email
                  </Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <Text style={styles.label}>Email Address</Text>

                <TextInput
                  style={[styles.input, errors.email && styles.inputError]}
                  placeholder="Enter your email"
                  placeholderTextColor="#999"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  returnKeyType="next"
                  value={email}
                  onSubmitEditing={() => passwordInputRef.current?.focus()}
                  onChangeText={value => {
                    setEmail(value);
                    setErrors(current => ({...current, email: ''}));
                  }}
                />
                {errors.email ? (
                  <Text style={styles.errorText}>{errors.email}</Text>
                ) : null}

                <Text style={styles.label}>Password</Text>

                <View style={styles.passwordContainer}>
                  <TextInput
                    ref={passwordInputRef}
                    style={styles.passwordInput}
                    placeholder="Enter your password"
                    placeholderTextColor="#999"
                    secureTextEntry={!showPassword}
                    returnKeyType="done"
                    value={password}
                    onSubmitEditing={Keyboard.dismiss}
                    onChangeText={value => {
                      setPassword(value);
                      setErrors(current => ({...current, password: ''}));
                    }}
                  />

                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}>
                    <Text style={styles.showText}>
                      {showPassword ? 'Hide' : 'Show'}
                    </Text>
                  </TouchableOpacity>
                </View>
                {errors.password ? (
                  <Text style={styles.errorText}>{errors.password}</Text>
                ) : null}

                <TouchableOpacity
                  style={styles.forgotButton}
                  onPress={() =>
                    navigation.navigate('ForgotPassword', {email})
                  }>
                  <Text style={styles.forgotText}>Forgot Password?</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.loginButton,
                    compactLayout && styles.compactLoginButton,
                  ]}
                  onPress={handleLogin}>
                  <Text style={styles.loginButtonText}>Login</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={() => switchLoginMethod('phone')}
                  style={styles.loginMethodToggle}>
                  <Text style={styles.loginMethodToggleText}>
                    Login with Mobile Number
                  </Text>
                </TouchableOpacity>

                <View
                  style={[
                    styles.divider,
                    compactLayout && styles.compactDivider,
                  ]}>
                  <View style={styles.dividerLine} />
                  <Text style={styles.dividerText}>OR CONTINUE WITH</Text>
                  <View style={styles.dividerLine} />
                </View>

                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={() => showSocialLoginNotice('Google')}
                  style={[
                    styles.socialButton,
                    compactLayout && styles.compactSocialButton,
                  ]}>
                  <Text style={styles.googleMark}>G</Text>
                  <Text style={styles.socialButtonText}>
                    Continue with Google
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={() => showSocialLoginNotice('Apple')}
                  style={[
                    styles.socialButton,
                    compactLayout && styles.compactSocialButton,
                  ]}>
                  <Apple size={18} color="#17131A" style={styles.appleMark} />
                  <Text style={styles.socialButtonText}>
                    Continue with Apple
                  </Text>
                </TouchableOpacity>
              </>
            )}

              <View
                style={[
                  styles.signupContainer,
                  compactLayout && styles.compactSignupContainer,
                ]}>
              <Text style={styles.accountText}>
                Don't have an account?
              </Text>

              <TouchableOpacity
                onPress={() => navigation.navigate('Signup')}>

                <Text style={styles.signupText}>
                  Sign Up
                </Text>

              </TouchableOpacity>
            </View>

          </View>
          <Text
            style={[
              styles.footer,
              compactLayout && styles.compactFooter,
            ]}>
            Your journey. Your health. Your companion. 💗
          </Text>

        </ScrollView>
      </KeyboardAvoidingView>
      <Modal
        animationType="fade"
        transparent
        visible={countryPickerVisible}
        onRequestClose={() => setCountryPickerVisible(false)}>
        <View style={styles.countryModalBackdrop}>
          <View style={styles.countryModal}>
            <Text style={styles.countryModalTitle}>Select country code</Text>
            <ScrollView
              style={[styles.countryOptions, {maxHeight: height * 0.6}]}>
              {phoneCountries.map(option => (
                <TouchableOpacity
                  key={option.code}
                  accessibilityRole="button"
                  style={styles.countryOption}
                  onPress={() => {
                    setCountry(option);
                    setCountryPickerVisible(false);
                    setPhoneError('');
                  }}>
                  <Text style={styles.countryOptionText}>
                    {getCountryFlag(option.code)}  {option.name} ({option.dialCode})
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => setCountryPickerVisible(false)}>
              <Text style={styles.countryCancel}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      <Modal
        animationType="fade"
        transparent
        visible={socialLoginProvider !== null}
        onRequestClose={() => setSocialLoginProvider(null)}>
        <View style={styles.socialNoticeRoot}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Close sign-in information"
            activeOpacity={1}
            onPress={() => setSocialLoginProvider(null)}
            style={styles.socialNoticeBackdrop}
          />
          <View
            accessibilityViewIsModal
            style={styles.socialNoticeCard}>
            <View style={styles.socialNoticeIcon}>
              {socialLoginProvider === 'Apple' ? (
                <Apple size={28} color="#17131A" />
              ) : (
                <Text style={styles.socialNoticeGoogleMark}>G</Text>
              )}
            </View>
            <Text style={styles.socialNoticeTitle}>
              {socialLoginProvider
                ? `Continue with ${socialLoginProvider}`
                : ''}
            </Text>
            <Text style={styles.socialNoticeMessage}>
              {socialLoginProvider
                ? `${socialLoginProvider} sign-in isn’t available yet. You can continue securely with your email and password while we set this up.`
                : ''}
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => setSocialLoginProvider(null)}
              style={styles.socialNoticePrimary}>
              <Text style={styles.socialNoticePrimaryText}>
                Continue with email
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => setSocialLoginProvider(null)}
              style={styles.socialNoticeDismiss}>
              <Text style={styles.socialNoticeDismissText}>Not now</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF7FA',
  },

  keyboardAvoiding: {
    flex: 1,
  },

  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: Platform.OS === 'android' ? 8 : 16,
  },

  compactScrollContainer: {
    justifyContent: 'flex-start',
    paddingTop: 12,
    paddingBottom: Platform.OS === 'android' ? 4 : 10,
  },

  narrowScrollContainer: {
    paddingHorizontal: 16,
  },

  header: {
    alignItems: 'center',
    marginBottom: 30,
  },

  compactHeader: {
    marginBottom: 16,
  },

  logo: {
    width: 68,
    height: 68,
    marginBottom: 10,
    resizeMode: 'contain',
  },

  compactLogo: {
    width: 44,
    height: 44,
    marginBottom: 4,
  },

  title: {
    fontSize: 30,
    fontWeight: '700',
    color: '#D85A7F',
    marginBottom: 8,
  },

  subtitle: {
    fontSize: 15,
    color: '#777',
    textAlign: 'center',
  },

  card: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 480,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 22,

    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.08,
    shadowRadius: 10,

    elevation: 5,
  },

  compactCard: {
    padding: 18,
  },

  narrowCard: {
    padding: 16,
  },

  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#444',
    marginBottom: 8,
    marginTop: 8,
  },

  input: {
    height: 52,
    borderWidth: 1,
    borderColor: '#E5D5DB',
    borderRadius: 12,
    paddingHorizontal: 15,
    fontSize: 15,
    color: '#333',
    backgroundColor: '#FFFBFC',
  },

  inputError: {
    borderColor: '#C62828',
  },

  phoneInputRow: {
    flexDirection: 'row',
    gap: 8,
  },

  countrySelector: {
    minWidth: 82,
    height: 52,
    borderWidth: 1,
    borderColor: '#E5D5DB',
    borderRadius: 12,
    backgroundColor: '#FFFBFC',
    justifyContent: 'center',
    alignItems: 'center',
  },

  countrySelectorText: {
    color: '#333',
    fontSize: 15,
    fontWeight: '600',
  },

  phoneInput: {
    flex: 1,
    height: 52,
    borderWidth: 1,
    borderColor: '#E5D5DB',
    borderRadius: 12,
    paddingHorizontal: 15,
    fontSize: 15,
    color: '#333',
    backgroundColor: '#FFFBFC',
  },

  phoneConsent: {
    color: '#888',
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
    marginTop: 10,
  },

  loginMethodToggle: {
    alignSelf: 'center',
    marginTop: 18,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },

  loginMethodToggleText: {
    color: '#D85A7F',
    fontSize: 14,
    fontWeight: '600',
  },

  disabledButton: {
    opacity: 0.65,
  },

  countryModalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 28,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
  },

  countryModal: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
  },

  countryModalTitle: {
    color: '#333',
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 12,
  },

  countryOptions: {
    flexGrow: 0,
  },

  countryOption: {
    minHeight: 46,
    justifyContent: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#F1E6EA',
  },

  countryOptionText: {
    color: '#444',
    fontSize: 15,
  },

  countryCancel: {
    color: '#D85A7F',
    fontSize: 15,
    fontWeight: '700',
    marginTop: 16,
    textAlign: 'right',
  },

  passwordContainer: {
    height: 52,
    borderWidth: 1,
    borderColor: '#E5D5DB',
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 15,
    backgroundColor: '#FFFBFC',
  },

  errorText: {
    color: '#C62828',
    fontSize: 12,
    marginTop: 6,
  },

  passwordInput: {
    flex: 1,
    fontSize: 15,
    color: '#333',
  },

  showText: {
    color: '#D85A7F',
    fontWeight: '600',
    paddingHorizontal: 15,
  },

  forgotButton: {
    alignSelf: 'flex-end',
    marginTop: 12,
  },

  forgotText: {
    color: '#D85A7F',
    fontSize: 14,
    fontWeight: '600',
  },

  loginButton: {
    height: 54,
    backgroundColor: '#D85A7F',
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 25,
  },

  compactLoginButton: {
    marginTop: 18,
  },

  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
  },

  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 22,
    marginBottom: 16,
  },

  compactDivider: {
    marginTop: 16,
    marginBottom: 12,
  },

  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E5D5DB',
  },

  dividerText: {
    color: '#999',
    fontSize: 11,
    fontWeight: '600',
    marginHorizontal: 12,
  },

  socialButton: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E5D5DB',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    marginBottom: 10,
  },

  compactSocialButton: {
    minHeight: 44,
    marginBottom: 7,
  },

  googleMark: {
    color: '#4285F4',
    fontSize: 19,
    fontWeight: '700',
    marginRight: 10,
  },

  appleMark: {
    marginRight: 10,
  },

  socialButtonText: {
    color: '#333',
    fontSize: 14,
    fontWeight: '600',
  },

  socialNoticeRoot: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },

  socialNoticeBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(23, 19, 26, 0.48)',
  },

  socialNoticeCard: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    elevation: 12,
    maxWidth: 420,
    padding: 24,
    shadowColor: '#17131A',
    shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.18,
    shadowRadius: 20,
    width: '100%',
  },

  socialNoticeIcon: {
    alignItems: 'center',
    backgroundColor: '#FFF2F6',
    borderRadius: 30,
    height: 60,
    justifyContent: 'center',
    marginBottom: 16,
    width: 60,
  },

  socialNoticeGoogleMark: {
    color: '#4285F4',
    fontSize: 28,
    fontWeight: '700',
  },

  socialNoticeTitle: {
    color: '#17131A',
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
  },

  socialNoticeMessage: {
    color: '#766D77',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 10,
    textAlign: 'center',
  },

  socialNoticePrimary: {
    alignItems: 'center',
    backgroundColor: '#D85A7F',
    borderRadius: 13,
    justifyContent: 'center',
    marginTop: 24,
    minHeight: 48,
    width: '100%',
  },

  socialNoticePrimaryText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },

  socialNoticeDismiss: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    minHeight: 40,
    width: '100%',
  },

  socialNoticeDismissText: {
    color: '#766D77',
    fontSize: 14,
    fontWeight: '600',
  },

  signupContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 25,
  },

  compactSignupContainer: {
    marginTop: 14,
  },

  accountText: {
    color: '#777',
    fontSize: 14,
  },

  signupText: {
    color: '#D85A7F',
    fontSize: 14,
    fontWeight: '700',
    marginLeft: 5,
  },

  footer: {
    textAlign: 'center',
    color: '#999',
    fontSize: 12,
    marginTop: 14,
  },

  compactFooter: {
    marginTop: 10,
  },
});

export default LoginScreen;