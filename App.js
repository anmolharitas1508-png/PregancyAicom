
import React from 'react';
import {StatusBar} from 'react-native';
import {
  SafeAreaProvider,
} from 'react-native-safe-area-context';
import MainNavigation from './src/navigation/mainnavigation';
import {AuthProvider} from './src/state/AuthContext';
import {HealthDataProvider} from './src/state/HealthDataContext';
import {PhoneAuthProvider} from './src/state/PhoneAuthContext';
import {ThemeProvider, useAppTheme} from './src/state/ThemeContext';
import PregnancySync from './src/state/PregnancySync';
import HealthDataRestore from './src/state/HealthDataRestore';
import {NotificationProvider} from './src/notifications/NotificationProvider';

function AppContent() {
  const {colors, isDark} = useAppTheme();

  return (
    <AuthProvider>
      <HealthDataProvider>
        <NotificationProvider>
          <PhoneAuthProvider>
            <StatusBar
              backgroundColor={colors.background}
              barStyle={isDark ? 'light-content' : 'dark-content'}
            />
            <MainNavigation />
            <HealthDataRestore />
            <PregnancySync />
          </PhoneAuthProvider>
        </NotificationProvider>
      </HealthDataProvider>
    </AuthProvider>
  );
}

function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AppContent />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

export default App;
