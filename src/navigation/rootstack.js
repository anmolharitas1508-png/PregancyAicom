import { createNativeStackNavigator } from '@react-navigation/native-stack'
import React from 'react'
import {StyleSheet} from 'react-native'
import {SafeAreaView} from 'react-native-safe-area-context'
import LoginScreen from '../screens/LoginScreens'
import OTPVerificationScreen from '../screens/OTPVerificationScreen'
import PhoneProfileSetupScreen from '../screens/PhoneProfileSetupScreen'
import SignupScreen from '../screens/SignupScreen'
import PregnancyQuestionnaireScreen from '../screens/PregnancyQuestionnaireScreen'
import BodyMeasurementsScreen from '../screens/BodyMeasurementsScreen'
import PrivacyFirstScreen from '../screens/PrivacyFirstScreen'
import ForgotPasswordScreen from '../screens/ForgotPasswordScreen'
import HomeScreen from '../screens/HomeScreen';
import PregnancyWeekScreen from '../screens/PregnancyWeekScreen';
import ProfileScreen from '../screens/ProfileScreen';
import AppExperienceScreen from '../screens/AppExperienceScreen';
import FeatureScreen from '../screens/FeatureScreen';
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
import MedicalDashboardScreen from '../screens/Medical/MedicalDashboardScreen';
import UltrasoundHistoryScreen from '../screens/Medical/UltrasoundHistoryScreen';
import TestReportsScreen from '../screens/Medical/TestReportsScreen';
import VaccinationScreen from '../screens/Medical/VaccinationScreen';
import MedicalNotesScreen from '../screens/Medical/MedicalNotesScreen';
import {useHealthData} from '../state/HealthDataContext';
import {getInitialProfileRoute} from '../utils/profileHealthData';
const Stack = createNativeStackNavigator()

const RootStack = () => {
  const {healthData, hydrated} = useHealthData();

  if (!hydrated) {
    return (
      <SafeAreaView style={styles.loadingContainer} />
    );
  }

  return (
  <Stack.Navigator
    initialRouteName={getInitialProfileRoute(healthData)}
    screenOptions={{headerShown: false}}>
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="OTPVerification" component={OTPVerificationScreen} />
        <Stack.Screen name="PhoneProfileSetup" component={PhoneProfileSetupScreen} />
        <Stack.Screen name="Signup" component={SignupScreen} />  
        <Stack.Screen
          name="PregnancyQuestionnaire"
          component={PregnancyQuestionnaireScreen}
        />
        <Stack.Screen name="AppExperience" component={AppExperienceScreen} />
        <Stack.Screen name="BodyMeasurements" component={BodyMeasurementsScreen} />
        <Stack.Screen name="PrivacyFirst" component={PrivacyFirstScreen} />
        <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
        <Stack.Screen name="Home" component={HomeScreen} />
        <Stack.Screen name="PregnancyWeek" component={PregnancyWeekScreen} />
        <Stack.Screen name="Medicines" component={MedicinesScreen} />
        <Stack.Screen name="Mood" component={MoodTrackerScreen} />
        <Stack.Screen name="Symptoms" component={SymptomsTrackerScreen} />
        <Stack.Screen name="WeightTracker" component={WeightTrackerScreen} />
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
        <Stack.Screen name="HealthChat" component={HealthChatScreen} />
        <Stack.Screen name="Timeline" component={FeatureScreen} />
        <Stack.Screen name="Tools" component={FeatureScreen} />
        <Stack.Screen name="Journal" component={PregnancyJournalScreen} />
        <Stack.Screen name="Profile" component={ProfileScreen} />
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
