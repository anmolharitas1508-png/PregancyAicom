import React, {useEffect, useState} from 'react';

import {
  Keyboard,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Image,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import AppIcon from '../components/AppIcon';
import {isValidEmail} from '../utils/validation';

const SignupScreen = ({navigation}) => {

  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [name, setName] = useState('');

  const [email, setEmail] = useState('');

  const [password, setPassword] = useState('');

  const [confirmPassword, setConfirmPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSubscription = Keyboard.addListener(showEvent, () =>
      setKeyboardVisible(true),
    );
    const hideSubscription = Keyboard.addListener(hideEvent, () =>
      setKeyboardVisible(false),
    );

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  // Signup Function
  const handleSignup = () => {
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

    if (!password.trim()) {
      nextErrors.password = 'Enter a password.';
    } else if (password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.';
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

    navigation.replace('PregnancyQuestionnaire', {
      userType: 'pregnant',
      name: name.trim(),
      email: normalizedEmail,
    });
  };


  return (
    <SafeAreaView style={styles.container}>

      <KeyboardAvoidingView
        style={{flex: 1}}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >

        <ScrollView
          contentContainerStyle={[
            styles.scrollContainer,
            keyboardVisible && styles.keyboardScrollContainer,
          ]}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >

          {/* Header */}

          <View style={[styles.header, keyboardVisible && styles.compactHeader]}>

            <Image
              source={require('../assets/images/ic_launcher_round.png')}
              style={[styles.logo, keyboardVisible && styles.compactLogo]}
            />

            <Text style={[styles.title, keyboardVisible && styles.compactTitle]}>
              Create Account
            </Text>

            <Text style={[styles.subtitle, keyboardVisible && styles.compactSubtitle]}>
              Your health journey starts here
            </Text>

          </View>


          {/* Signup Card */}

          <View style={styles.card}>

            {/* Full Name */}

            <Text style={styles.label}>
              Full Name
            </Text>

            <TextInput
              style={[styles.input, errors.name && styles.inputError]}
              placeholder="Enter your name"
              placeholderTextColor="#999"
              value={name}
              onChangeText={value => {
                setName(value);
                setErrors(current => ({...current, name: ''}));
              }}
              autoCapitalize="words"
            />
            {errors.name ? (
              <Text style={styles.errorText}>{errors.name}</Text>
            ) : null}


            {/* Email */}

            <Text style={styles.label}>
              Email Address
            </Text>

            <TextInput
              style={[styles.input, errors.email && styles.inputError]}
              placeholder="Enter your email"
              placeholderTextColor="#999"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              value={email}
              onChangeText={value => {
                setEmail(value);
                setErrors(current => ({...current, email: ''}));
              }}
            />
            {errors.email ? (
              <Text style={styles.errorText}>{errors.email}</Text>
            ) : null}


            {/* Password */}

            <Text style={styles.label}>
              Password
            </Text>

            <View
              style={[
                styles.passwordContainer,
                errors.password && styles.inputError,
              ]}>

              <TextInput
                style={styles.passwordInput}
                placeholder="Create a password"
                placeholderTextColor="#999"
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={value => {
                  setPassword(value);
                  setErrors(current => ({
                    ...current,
                    password: '',
                    confirmPassword: '',
                  }));
                }}
              />

              <TouchableOpacity
                onPress={() =>
                  setShowPassword(!showPassword)
                }
              >
                <Text style={styles.showText}>
                  {showPassword ? 'Hide' : 'Show'}
                </Text>
              </TouchableOpacity>

            </View>
            {errors.password ? (
              <Text style={styles.errorText}>{errors.password}</Text>
            ) : null}


            {/* Confirm Password */}

            <Text style={styles.label}>
              Confirm Password
            </Text>

            <View
              style={[
                styles.passwordContainer,
                errors.confirmPassword && styles.inputError,
              ]}>

              <TextInput
                style={styles.passwordInput}
                placeholder="Confirm your password"
                placeholderTextColor="#999"
                secureTextEntry={!showConfirmPassword}
                value={confirmPassword}
                onChangeText={value => {
                  setConfirmPassword(value);
                  setErrors(current => ({
                    ...current,
                    confirmPassword: '',
                  }));
                }}
              />

              <TouchableOpacity
                onPress={() =>
                  setShowConfirmPassword(!showConfirmPassword)
                }
              >
                <Text style={styles.showText}>
                  {showConfirmPassword ? 'Hide' : 'Show'}
                </Text>
              </TouchableOpacity>

            </View>
            {errors.confirmPassword ? (
              <Text style={styles.errorText}>{errors.confirmPassword}</Text>
            ) : null}


            <TouchableOpacity
              style={styles.signupButton}
              onPress={handleSignup}
            >
              <Text style={styles.signupButtonText}>Continue</Text>
            </TouchableOpacity>


            {/* Login */}

            <View style={styles.loginContainer}>

              <Text style={styles.accountText}>
                Already have an account?
              </Text>

              <TouchableOpacity
                onPress={() => navigation.navigate('Login')}
              >

                <Text style={styles.loginText}>
                  Login
                </Text>

              </TouchableOpacity>

            </View>

          </View>


          {/* Footer */}

          {!keyboardVisible && (
            <View style={styles.footerContainer}>
              <Text style={styles.footer}>
                Your journey. Your health. Your companion.
              </Text>
              <AppIcon name="heart" size={14} color="#D85A7F" />
            </View>
          )}

        </ScrollView>

      </KeyboardAvoidingView>

    </SafeAreaView>
  );
};


const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: '#FFF7FA',
  },

  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 25,
  },

  keyboardScrollContainer: {
    justifyContent: 'flex-start',
    paddingTop: 12,
    paddingBottom: 16,
  },

  header: {
    alignItems: 'center',
    marginBottom: 25,
  },

  compactHeader: {
    marginBottom: 12,
  },

  logo: {
    width: 75,
    height: 75,
    marginBottom: 10,
    resizeMode: 'contain',
  },

  compactLogo: {
    width: 44,
    height: 44,
    marginBottom: 4,
  },

  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#D85A7F',
    marginBottom: 7,
  },

  compactTitle: {
    fontSize: 22,
    marginBottom: 3,
  },

  subtitle: {
    fontSize: 14,
    color: '#777',
    textAlign: 'center',
  },

  compactSubtitle: {
    fontSize: 12,
  },

  card: {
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

  errorText: {
    color: '#C62828',
    fontSize: 12,
    marginTop: 6,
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

  signupButton: {
    height: 54,
    backgroundColor: '#D85A7F',
    borderRadius: 14,

    justifyContent: 'center',
    alignItems: 'center',

    marginTop: 20,
  },

  disabledButton: {
    opacity: 0.5,
  },

  signupButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
  },

  loginContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 22,
  },

  accountText: {
    color: '#777',
    fontSize: 14,
  },

  loginText: {
    color: '#D85A7F',
    fontSize: 14,
    fontWeight: '700',
    marginLeft: 5,
  },

  footer: {
    textAlign: 'center',
    color: '#999',
    fontSize: 12,
  },

  footerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginTop: 25,
  },

});

export default SignupScreen;