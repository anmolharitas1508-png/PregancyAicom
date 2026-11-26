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
import {getAuth, updateProfile} from '@react-native-firebase/auth';
import AppIcon from '../components/AppIcon';

const PhoneProfileSetupScreen = ({navigation}) => {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleContinue = async () => {
    const displayName = name.trim();
    if (!displayName) {
      setError('Enter your name to continue.');
      return;
    }

    const user = getAuth().currentUser;
    if (!user) {
      setError('Your verified session has expired. Please sign in again.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await updateProfile(user, {displayName});
      navigation.navigate('AppExperience', {
        userType: 'pregnant',
        phoneAuthenticated: true,
      });
    } catch (profileError) {
      setError(
        profileError instanceof Error
          ? profileError.message
          : 'Could not save your profile. Please try again.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled">
          <View style={styles.card}>
            <View style={styles.iconBadge}>
              <AppIcon name="flower" size={28} color="#D85A7F" />
            </View>
            <Text style={styles.title}>Complete your profile</Text>
            <Text style={styles.subtitle}>
              Your mobile number is verified. What should we call you?
            </Text>
            <Text style={styles.label}>Your Name</Text>
            <TextInput
              style={[styles.input, error && styles.inputError]}
              placeholder="Enter your name"
              placeholderTextColor="#999"
              autoCapitalize="words"
              returnKeyType="done"
              value={name}
              onChangeText={value => {
                setName(value);
                setError('');
              }}
              onSubmitEditing={handleContinue}
            />
            {error ? (
              <Text accessibilityRole="alert" style={styles.errorText}>
                {error}
              </Text>
            ) : null}
            <TouchableOpacity
              accessibilityRole="button"
              disabled={saving}
              style={[styles.button, saving && styles.disabledButton]}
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
