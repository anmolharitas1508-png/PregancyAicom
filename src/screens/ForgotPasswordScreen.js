import React, {useState} from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

const ForgotPasswordScreen = ({navigation, route}) => {
  const [email, setEmail] = useState(route.params?.email ?? '');
  const [message, setMessage] = useState('');

  const handleSubmit = () => {
    const normalizedEmail = email.trim();

    if (!normalizedEmail) {
      setMessage('Enter your email address to continue.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setMessage('Enter a valid email address.');
      return;
    }

    setMessage(
      'Password recovery is not connected yet. Connect an authentication service to send reset instructions.',
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <Image
              source={require('../assets/images/ic_launcher_round.png')}
              style={styles.logo}
            />
            <Text style={styles.title}>Forgot Password?</Text>
            <Text style={styles.subtitle}>
              Enter the email address associated with your account.
            </Text>
          </View>

          <View style={styles.form}>
            <Text style={styles.label}>Email Address</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your email"
              placeholderTextColor="#999"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              value={email}
              onChangeText={value => {
                setEmail(value);
                setMessage('');
              }}
            />

            {message ? <Text style={styles.message}>{message}</Text> : null}

            <TouchableOpacity
              style={styles.submitButton}
              onPress={handleSubmit}
              accessibilityRole="button">
              <Text style={styles.submitButtonText}>Send Reset Instructions</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.goBack()}
              accessibilityRole="button">
              <Text style={styles.backButtonText}>Back to Login</Text>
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
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 30,
  },
  header: {
    alignItems: 'center',
    marginBottom: 30,
  },
  logo: {
    width: 75,
    height: 75,
    marginBottom: 16,
    resizeMode: 'contain',
  },
  title: {
    color: '#D85A7F',
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 8,
  },
  subtitle: {
    color: '#777',
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  form: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    elevation: 5,
    padding: 22,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 10,
  },
  label: {
    color: '#444',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#FFFBFC',
    borderColor: '#E5D5DB',
    borderRadius: 8,
    borderWidth: 1,
    color: '#333',
    fontSize: 15,
    height: 52,
    paddingHorizontal: 15,
  },
  message: {
    color: '#9A3D58',
    fontSize: 13,
    lineHeight: 19,
    marginTop: 12,
  },
  submitButton: {
    alignItems: 'center',
    backgroundColor: '#D85A7F',
    borderRadius: 8,
    height: 54,
    justifyContent: 'center',
    marginTop: 22,
  },
  submitButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
  },
  backButton: {
    alignItems: 'center',
    marginTop: 20,
    paddingVertical: 8,
  },
  backButtonText: {
    color: '#D85A7F',
    fontSize: 14,
    fontWeight: '700',
  },
});

export default ForgotPasswordScreen;