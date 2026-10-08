import { createNativeStackNavigator } from '@react-navigation/native-stack'
import React from 'react'
import LoginScreen from '../screens/LoginScreens'
import SignupScreen from '../screens/SignupScreen'
import UserTypeScreen from '../screens/UserTypeScreen'
import ForgotPasswordScreen from '../screens/ForgotPasswordScreen'
import HomeScreen from '../screens/HomeScreen';
import FeatureScreen from '../screens/FeatureScreen';
import {
  AppointmentScreen,
  CycleScreen,
  LogPeriodScreen,
  MedicinesScreen,
  MoodScreen,
  SymptomsScreen,
} from '../screens/TrackingScreens';
const Stack = createNativeStackNavigator()

const RootStack = () => {
  return (
  <Stack.Navigator  screenOptions={{headerShown: false}}> 
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Signup" component={SignupScreen} />  
        <Stack.Screen name="UserType" component={UserTypeScreen} />
        <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
        <Stack.Screen name="Home" component={HomeScreen} />
        <Stack.Screen name="Cycle" component={CycleScreen} />
        <Stack.Screen name="Medicines" component={MedicinesScreen} />
        <Stack.Screen name="Mood" component={MoodScreen} />
        <Stack.Screen name="Symptoms" component={SymptomsScreen} />
        <Stack.Screen name="Appointment" component={AppointmentScreen} />
        <Stack.Screen name="LogPeriod" component={LogPeriodScreen} />
        <Stack.Screen name="Pregnancy" component={FeatureScreen} />
        <Stack.Screen name="Recovery" component={FeatureScreen} />
        <Stack.Screen name="Timeline" component={FeatureScreen} />
        <Stack.Screen name="Tools" component={FeatureScreen} />
        <Stack.Screen name="Journal" component={FeatureScreen} />
        <Stack.Screen name="Profile" component={FeatureScreen} />
        <Stack.Screen name="Insight" component={FeatureScreen} />
  </Stack.Navigator>
  )
}

export default RootStack
