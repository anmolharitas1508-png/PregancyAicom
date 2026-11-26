import React, {useState} from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {getApps} from '@react-native-firebase/app';
import {getAuth} from '@react-native-firebase/auth';
import {useHealthData} from '../state/HealthDataContext';

const PrivacyFirstScreen = ({navigation, route}) => {
  const {healthData, updateHealthData} = useHealthData();
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [healthDataConsent, setHealthDataConsent] = useState(false);

  const acceptAll = () => {
    setTermsAccepted(true);
    setHealthDataConsent(true);
  };

  const continueOnboarding = () => {
    if (!termsAccepted) {
      return;
    }

    updateHealthData('termsAccepted', true);
    updateHealthData('healthDataConsent', healthDataConsent);

    if (route.params?.phoneAuthenticated) {
      const phoneUser =
        getApps().length > 0 ? getAuth().currentUser : null;
      const nextScreen = healthData.pregnancyQuestionnaireCompleted
        ? 'Home'
        : 'PregnancyQuestionnaire';
      navigation.reset({
        index: 0,
        routes: [{
          name: nextScreen,
          params: {
            userType: route.params.userType || 'pregnant',
            name: phoneUser?.displayName || healthData.displayName,
            email: phoneUser?.email || healthData.accountEmail,
            termsAccepted: true,
            healthDataConsent,
          },
        }],
      });
      return;
    }

    navigation.navigate('Login', {userType: route.params?.userType});
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <Image
          accessibilityLabel="Privacy and data protection illustration"
          source={require('../assets/images/privacy-policy.png')}
          style={styles.illustration}
        />

        <Text style={styles.title}>Your privacy comes first</Text>

        <View style={styles.consentRow}>
          <TouchableOpacity
            accessibilityLabel="Agree to the Privacy Policy and Terms of Use"
            accessibilityRole="checkbox"
            accessibilityState={{checked: termsAccepted}}
            onPress={() => setTermsAccepted(current => !current)}
            style={styles.checkboxButton}>
            <View
              style={[
                styles.checkbox,
                termsAccepted && styles.checkedCheckbox,
              ]}>
              {termsAccepted ? <Text style={styles.checkmark}>✓</Text> : null}
            </View>
          </TouchableOpacity>
          <Text style={styles.consentCopy}>
            I agree to PregancyAico’s{' '}
            <Text
              onPress={() => navigation.navigate('PrivacyPolicy')}
              style={styles.link}>
              Privacy Policy
            </Text>{' '}
            and{' '}
            <Text
              onPress={() => navigation.navigate('TermsOfService')}
              style={styles.link}>
              Terms of Use
            </Text>
            .
          </Text>
        </View>

        <View style={styles.consentRow}>
          <TouchableOpacity
            accessibilityLabel="Allow health information to personalize the app"
            accessibilityRole="checkbox"
            accessibilityState={{checked: healthDataConsent}}
            onPress={() => setHealthDataConsent(current => !current)}
            style={styles.checkboxButton}>
            <View
              style={[
                styles.checkbox,
                healthDataConsent && styles.checkedCheckbox,
              ]}>
              {healthDataConsent ? (
                <Text style={styles.checkmark}>✓</Text>
              ) : null}
            </View>
          </TouchableOpacity>
          <Text style={styles.consentCopy}>
            I consent to using my health information to personalize PregancyAico.
            {'\n'}
            <Text
              onPress={() => navigation.navigate('PrivacyPolicy')}
              style={styles.link}>
              Learn more in our Privacy Policy.
            </Text>
          </Text>
        </View>

        <Text style={styles.note}>
          Health-data personalization is optional. You can continue without
          enabling it.
        </Text>

        <TouchableOpacity
          accessibilityRole="button"
          onPress={acceptAll}
          style={styles.acceptAllButton}>
          <Text style={styles.acceptAllText}>Accept all</Text>
        </TouchableOpacity>

        <TouchableOpacity
          accessibilityRole="button"
          accessibilityState={{disabled: !termsAccepted}}
          disabled={!termsAccepted}
          onPress={continueOnboarding}
          style={[
            styles.nextButton,
            !termsAccepted && styles.disabledButton,
          ]}>
          <Text style={styles.nextText}>Next</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 28,
    paddingTop: 8,
    paddingBottom: 20,
  },
  illustration: {
    alignSelf: 'center',
    height: 205,
    marginBottom: 8,
    resizeMode: 'contain',
    width: 230,
  },
  title: {
    color: '#111111',
    fontSize: 32,
    fontWeight: '700',
    marginBottom: 24,
    textAlign: 'center',
  },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 22,
  },
  checkboxButton: {
    paddingTop: 3,
    paddingRight: 13,
  },
  checkbox: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#BDBDBD',
    borderRadius: 10,
  },
  checkedCheckbox: {
    backgroundColor: '#FF5B82',
    borderColor: '#FF5B82',
  },
  checkmark: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 15,
  },
  consentCopy: {
    flex: 1,
    color: '#171717',
    fontSize: 17,
    lineHeight: 27,
  },
  link: {
    color: '#FF5B82',
  },
  note: {
    color: '#777777',
    fontSize: 15,
    lineHeight: 24,
    marginLeft: 33,
    marginTop: -7,
  },
  acceptAllButton: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 'auto',
    minHeight: 52,
  },
  acceptAllText: {
    color: '#FF5B82',
    fontSize: 17,
    fontWeight: '700',
  },
  nextButton: {
    height: 58,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FF5B82',
    borderRadius: 32,
    marginTop: 10,
  },
  disabledButton: {
    backgroundColor: '#FFA4B9',
  },
  nextText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
  },
});

export default PrivacyFirstScreen;
