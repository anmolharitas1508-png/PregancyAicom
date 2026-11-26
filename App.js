
import React, {useEffect} from 'react';
import {StatusBar} from 'react-native';
import notifee from '@notifee/react-native';
import {
  SafeAreaProvider,
} from 'react-native-safe-area-context';
import MainNavigation from './src/navigation/mainnavigation';
import {HealthDataProvider} from './src/state/HealthDataContext';
import {PhoneAuthProvider} from './src/state/PhoneAuthContext';
import {handleMedicineReminderExpiryEvent} from './src/utils/reminders';

function App() {
  useEffect(
    () => notifee.onForegroundEvent(handleMedicineReminderExpiryEvent),
    [],
  );

  return (
    <SafeAreaProvider>
      <HealthDataProvider>
        <PhoneAuthProvider>
          <StatusBar
            backgroundColor="#F8E3EC"
            barStyle="dark-content"
          />
          <MainNavigation />
        </PhoneAuthProvider>
      </HealthDataProvider>
    </SafeAreaProvider>
  );
}



export default App;
