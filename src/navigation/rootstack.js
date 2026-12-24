import { createNativeStackNavigator } from '@react-navigation/native-stack'
import React, {useEffect, useState} from 'react'
import {ActivityIndicator, StyleSheet} from 'react-native'
import {SafeAreaView} from 'react-native-safe-area-context'
import LoginScreen from '../screens/LoginScreens'
import OTPVerificationScreen from '../screens/OTPVerificationScreen'
import PhoneProfileSetupScreen from '../screens/PhoneProfileSetupScreen'
import AccountCheckScreen from '../components/auth/AccountCheckScreen'
import SignupScreen from '../screens/SignupScreen'
import OnboardingStepsScreen from '../screens/OnboardingStepsScreen'
import ForgotPasswordScreen from '../screens/ForgotPasswordScreen'
import ResetPasswordOtpScreen from '../screens/ResetPasswordOtpScreen'
import NewPasswordScreen from '../screens/NewPasswordScreen'
import VerifyPhoneScreen from '../screens/VerifyPhoneScreen'
import VerifyEmailScreen from '../screens/VerifyEmailScreen'
import HomeScreen from '../screens/HomeScreen';
import PregnancyWeekScreen from '../screens/PregnancyWeekScreen';
import ProfileScreen from '../screens/ProfileScreen';
import FeatureScreen from '../screens/FeatureScreen';
import NotificationsScreen from '../screens/NotificationsScreen';
import NotificationSettingsScreen from '../screens/NotificationSettingsScreen';
import {
  AppointmentScreen,
  MedicinesScreen,
  PregnancyScreen,
  PregnancyTestScreen,
  RemindersScreen,
  HealthChatScreen,
} from '../screens/TrackingScreens';
import {
  BloodPressureScreen,
  BloodSugarScreen,
  MoodTrackerScreen,
  SleepTrackerScreen,
  SymptomsTrackerScreen,
  WaterIntakeScreen,
  WeightTrackerScreen,
} from '../screens/Health/HealthTrackerScreens';
import PregnancyJournalScreen from '../screens/Health/PregnancyJournalScreen';
import WeightHistoryScreen from '../screens/Health/WeightHistoryScreen';
import KickCounterScreen from '../screens/Health/KickCounterScreen';
import KickHistoryScreen from '../screens/Health/KickHistoryScreen';
import KickInsightsScreen from '../screens/Health/KickInsightsScreen';
import KickSessionSummaryScreen from '../screens/Health/KickSessionSummaryScreen';
import HospitalBagScreen from '../screens/Health/HospitalBagScreen';
import KegelExerciseScreen from '../screens/Health/KegelExerciseScreen';
import KegelSessionScreen from '../screens/Health/KegelSessionScreen';
import KegelHistoryScreen from '../screens/Health/KegelHistoryScreen';
import PartnerScreen from '../screens/PartnerScreen';
import UploadedFilesScreen from '../screens/Medical/UploadedFilesScreen';
import MedicalDashboardScreen from '../screens/Medical/MedicalDashboardScreen';
import UltrasoundHistoryScreen from '../screens/Medical/UltrasoundHistoryScreen';
import TestReportsScreen from '../screens/Medical/TestReportsScreen';
import VaccinationScreen from '../screens/Medical/VaccinationScreen';
import MedicalNotesScreen from '../screens/Medical/MedicalNotesScreen';
import {useHealthData} from '../state/HealthDataContext';
import {useAuth} from '../state/AuthContext';
import {useAppTheme} from '../state/ThemeContext';
const Stack = createNativeStackNavigator()

const FINISH_HOLD_MS = 400;

const recoveryScreenOptions = {animation: 'slide_from_right'}


export const getSignedInRoute = (
  user,
  healthData,
  signupInProgress = false,
  onboardingStatus = null,
  needsProfileName = false,
) => {
  if (needsProfileName || (user.phoneNumber && !user.displayName)) {
    return 'PhoneProfileSetup';
  }
  if (onboardingStatus && !onboardingStatus.completed) {
    return 'PregnancyQuestionnaire';
  }
  if (onboardingStatus?.completed) {
    return 'Home';
  }
  if (signupInProgress) {
    return 'PregnancyQuestionnaire';
  }
  return 'Home';
};

const RootStack = () => {
  const {colors} = useAppTheme();
  const {hydrated, healthData} = useHealthData();
  const {
    user,
    initializing,
    signupInProgress,
    onboardingStatus,
    needsProfileName,
    accountCheck,
    isNewUser,
    emailVerificationPending,
  } = useAuth();

  const [previousCheck, setPreviousCheck] = useState(accountCheck);
  const [finishing, setFinishing] = useState(false);
  if (previousCheck !== accountCheck) {
    setPreviousCheck(accountCheck);
    if (previousCheck === 'checking' && accountCheck === 'ready' && user) {
      setFinishing(true);
    }
  }
  useEffect(() => {
    if (!finishing) {
      return undefined;
    }
    const timer = setTimeout(() => setFinishing(false), FINISH_HOLD_MS);
    return () => clearTimeout(timer);
  }, [finishing]);

  if (!hydrated || initializing) {
    return (
      <SafeAreaView
        style={[styles.loadingContainer, {backgroundColor: colors.background}]}>
        <ActivityIndicator color={colors.pink} size="large" />
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <Stack.Navigator
        key="signed-out"
        initialRouteName="Login"
        screenOptions={{headerShown: false}}>
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Signup" component={SignupScreen} />
        <Stack.Screen name="PrivacyPolicy" component={FeatureScreen} />
        <Stack.Screen name="TermsOfService" component={FeatureScreen} />
        <Stack.Screen
          name="ForgotPassword"
          component={ForgotPasswordScreen}
          options={recoveryScreenOptions}
        />
        <Stack.Screen
          name="ResetPasswordOtp"
          component={ResetPasswordOtpScreen}
          options={recoveryScreenOptions}
        />
        <Stack.Screen
          name="NewPassword"
          component={NewPasswordScreen}
          options={recoveryScreenOptions}
        />
        <Stack.Screen name="OTPVerification" component={OTPVerificationScreen} />
      </Stack.Navigator>
    );
  }

  // Email/password account with an unverified email (after sign-up, login or
  // app restart): only the verification screen is reachable. No Home,
  // onboarding or other protected screen is registered in this navigator.
  if (emailVerificationPending) {
    return (
      <Stack.Navigator
        key={`verify-email-${user.uid}`}
        initialRouteName="VerifyEmail"
        screenOptions={{headerShown: false}}>
        <Stack.Screen name="VerifyEmail" component={VerifyEmailScreen} />
      </Stack.Navigator>
    );
  }

  if (accountCheck === 'checking' || accountCheck === 'error' || finishing) {
    return <AccountCheckScreen isNewUser={isNewUser} />;
  }

  const signedInRoute = getSignedInRoute(
    user,
    healthData,
    signupInProgress,
    onboardingStatus,
    needsProfileName,
  );

  return (
  <Stack.Navigator
    key={`signed-in-${user.uid}-${signedInRoute}`}
    initialRouteName={signedInRoute}
    screenOptions={{headerShown: false}}>
        <Stack.Screen name="PhoneProfileSetup" component={PhoneProfileSetupScreen} />
        <Stack.Screen
          name="PregnancyQuestionnaire"
          component={OnboardingStepsScreen}
        />
        <Stack.Screen name="Home" component={HomeScreen} />
        <Stack.Screen name="PregnancyWeek" component={PregnancyWeekScreen} />
        <Stack.Screen name="Medicines" component={MedicinesScreen} />
        <Stack.Screen name="Mood" component={MoodTrackerScreen} />
        <Stack.Screen name="Symptoms" component={SymptomsTrackerScreen} />
        <Stack.Screen name="WeightTracker" component={WeightTrackerScreen} />
        <Stack.Screen name="WeightHistory" component={WeightHistoryScreen} />
        <Stack.Screen name="KickCounter" component={KickCounterScreen} />
        <Stack.Screen name="KickHistory" component={KickHistoryScreen} />
        <Stack.Screen name="KickInsights" component={KickInsightsScreen} />
        <Stack.Screen
          name="KickSessionSummary"
          component={KickSessionSummaryScreen}
        />
        <Stack.Screen name="HospitalBag" component={HospitalBagScreen} />
        <Stack.Screen name="KegelExercise" component={KegelExerciseScreen} />
        <Stack.Screen name="KegelSession" component={KegelSessionScreen} />
        <Stack.Screen name="KegelHistory" component={KegelHistoryScreen} />
        <Stack.Screen name="Partner" component={PartnerScreen} />
        <Stack.Screen name="UploadedFiles" component={UploadedFilesScreen} />
        <Stack.Screen name="BloodPressure" component={BloodPressureScreen} />
        <Stack.Screen name="BloodSugar" component={BloodSugarScreen} />
        <Stack.Screen name="WaterIntake" component={WaterIntakeScreen} />
        <Stack.Screen name="SleepTracker" component={SleepTrackerScreen} />
        <Stack.Screen name="PregnancyJournal" component={PregnancyJournalScreen} />
        <Stack.Screen name="MedicalDashboard" component={MedicalDashboardScreen} />
        <Stack.Screen name="UltrasoundHistory" component={UltrasoundHistoryScreen} />
        <Stack.Screen name="TestReports" component={TestReportsScreen} />
        <Stack.Screen name="Vaccinations" component={VaccinationScreen} />
        <Stack.Screen name="MedicalNotes" component={MedicalNotesScreen} />
        <Stack.Screen name="Appointment" component={AppointmentScreen} />
        <Stack.Screen name="Pregnancy" component={PregnancyScreen} />
        <Stack.Screen name="PregnancyTests" component={PregnancyTestScreen} />
        <Stack.Screen name="Reminders" component={RemindersScreen} />
        <Stack.Screen name="Notifications" component={NotificationsScreen} />
        <Stack.Screen
          name="NotificationSettings"
          component={NotificationSettingsScreen}
        />
        <Stack.Screen name="HealthChat" component={HealthChatScreen} />
        <Stack.Screen name="Timeline" component={FeatureScreen} />
        <Stack.Screen name="Tools" component={FeatureScreen} />
        <Stack.Screen name="Journal" component={PregnancyJournalScreen} />
        <Stack.Screen name="Profile" component={ProfileScreen} />
        <Stack.Screen
          name="VerifyPhone"
          component={VerifyPhoneScreen}
          options={recoveryScreenOptions}
        />
        <Stack.Screen name="Insight" component={FeatureScreen} />
        <Stack.Screen name="HelpCenter" component={FeatureScreen} />
        <Stack.Screen name="PrivacyPolicy" component={FeatureScreen} />
        <Stack.Screen name="TermsOfService" component={FeatureScreen} />
  </Stack.Navigator>
  )
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF8FC',
  },
});

export default RootStack
