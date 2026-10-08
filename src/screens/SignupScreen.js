import React, {useState} from 'react';

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Image,
} from 'react-native';

const SignupScreen = ({navigation}) => {

  // Full Name
  const [name, setName] = useState('');

  // Email
  const [email, setEmail] = useState('');

  // Password
  const [password, setPassword] = useState('');

  // Confirm Password
  const [confirmPassword, setConfirmPassword] = useState('');

  // Show / Hide Password
  const [showPassword, setShowPassword] = useState(false);

  // Show / Hide Confirm Password
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Signup Function
  const handleSignup = () => {

    // Check all fields
    if (!name || !email || !password || !confirmPassword) {
      console.log('Please fill all fields');
      return;
    }

    // Check password length
    if (password.length < 6) {
      console.log('Password must be at least 6 characters');
      return;
    }

    // Check password match
    if (password !== confirmPassword) {
      console.log('Passwords do not match');
      return;
    }

    // Testing
    console.log('Name:', name);
    console.log('Email:', email);

    // API will be connected here later

    navigation.navigate('UserType');
  };


  return (
    <SafeAreaView style={styles.container}>

      <KeyboardAvoidingView
        style={{flex: 1}}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >

        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >

          {/* Header */}

          <View style={styles.header}>

            <Image
              source={require('../assets/images/ic_launcher_round.png')}
              style={styles.logo}
            />

            <Text style={styles.title}>
              Create Account
            </Text>

            <Text style={styles.subtitle}>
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
              style={styles.input}
              placeholder="Enter your name"
              placeholderTextColor="#999"
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
            />


            {/* Email */}

            <Text style={styles.label}>
              Email Address
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Enter your email"
              placeholderTextColor="#999"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />


            {/* Password */}

            <Text style={styles.label}>
              Password
            </Text>

            <View style={styles.passwordContainer}>

              <TextInput
                style={styles.passwordInput}
                placeholder="Create a password"
                placeholderTextColor="#999"
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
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


            {/* Confirm Password */}

            <Text style={styles.label}>
              Confirm Password
            </Text>

            <View style={styles.passwordContainer}>

              <TextInput
                style={styles.passwordInput}
                placeholder="Confirm your password"
                placeholderTextColor="#999"
                secureTextEntry={!showConfirmPassword}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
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

          <Text style={styles.footer}>
            Your journey. Your health. Your companion. 💗
          </Text>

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

  header: {
    alignItems: 'center',
    marginBottom: 25,
  },

  logo: {
    width: 75,
    height: 75,
    marginBottom: 10,
    resizeMode: 'contain',
  },

  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#D85A7F',
    marginBottom: 7,
  },

  subtitle: {
    fontSize: 14,
    color: '#777',
    textAlign: 'center',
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
    marginTop: 22,
  },

});

export default SignupScreen;