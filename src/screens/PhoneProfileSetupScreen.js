import React, {useState} from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import AppIcon from '../components/AppIcon';
import {getAuthErrorMessage, updateDisplayName} from '../services/authService';
import {ApiError, fieldErrorsOf} from '../services/api/apiClient';
import {
  splitFullName,
  validateFullName,
} from '../services/api/sessionService';
import {useAuth} from '../state/AuthContext';
import {useAppTheme} from '../state/ThemeContext';

// Message for a failed save: the field problem for a 422, the backend's own
// message for other API errors, or the Firebase message.
const saveErrorMessage = error => {
  if (error instanceof ApiError) {
    const fields = fieldErrorsOf(error);
    return (
      fields.first_name ||
      fields.last_name ||
      fields.phone_number ||
      error.message
    );
  }
  return getAuthErrorMessage(
    error,
    'Could not save your profile. Please try again.',
  );
};

const PhoneProfileSetupScreen = ({navigation}) => {
  const {colors, isDark} = useAppTheme();
  const {user, refreshUser, updateBackendUser} = useAuth();
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleContinue = async () => {
    const displayName = name.trim().replace(/\s+/g, ' ');
    const nameError = validateFullName(displayName);
    if (nameError) {
      setError(
        nameError === 'Enter your name.'
          ? 'Enter your name to continue.'
          : nameError,
      );
      return;
    }

    setSaving(true);
    setError('');
    try {
      // Backend first, so a rejected name never reaches Firebase.
      await updateBackendUser({
        ...splitFullName(displayName),
        // Firebase phone numbers are already international (+91…).
        ...(user?.phoneNumber ? {phone_number: user.phoneNumber} : {}),
      });
      await updateDisplayName(displayName);
      await refreshUser();
      // Phone verification is a login flow, so it must not start signup onboarding.
      navigation.reset({
        index: 0,
        routes: [{name: 'Home'}],
      });
    } catch (profileError) {
      setError(saveErrorMessage(profileError));
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView
      style={[styles.container, {backgroundColor: colors.background}]}>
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
              <AppIcon name="flower" size={28} color={colors.pink} />
            </View>
            <Text style={[styles.title, {color: colors.pink}]}>
              Complete your profile
            </Text>
            <Text style={[styles.subtitle, {color: colors.muted}]}>
              Your mobile number is verified. What should we call you?
            </Text>
            <Text style={[styles.label, {color: colors.ink}]}>Your Name</Text>
            <TextInput
              keyboardAppearance={isDark ? 'dark' : 'light'}
              style={[
                styles.input,
                {
                  backgroundColor: colors.background,
                  borderColor: error ? colors.error : colors.border,
                  color: colors.ink,
                },
              ]}
              placeholder="Enter your name"
              placeholderTextColor={colors.muted}
              autoCapitalize="words"
              maxLength={101}
              returnKeyType="done"
              value={name}
              onChangeText={value => {
                setName(value);
                setError('');
              }}
              onSubmitEditing={handleContinue}
            />
            {error ? (
              <Text
                accessibilityRole="alert"
                style={[styles.errorText, {color: colors.error}]}>
                {error}
              </Text>
            ) : null}
            <TouchableOpacity
              accessibilityRole="button"
              disabled={saving}
              style={[
                styles.button,
                {backgroundColor: colors.pink},
                saving && styles.disabledButton,
              ]}
              onPress={handleContinue}>
              {saving ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.buttonText}>Continue</Text>
              )}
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
    fontSize: 25,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    color: '#777',
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 22,
    textAlign: 'center',
  },
  label: {
    color: '#444',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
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
    fontSize: 13,
    marginTop: 8,
  },
  button: {
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#D85A7F',
    borderRadius: 14,
    marginTop: 22,
  },
  disabledButton: {
    opacity: 0.65,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});

export default PhoneProfileSetupScreen;
