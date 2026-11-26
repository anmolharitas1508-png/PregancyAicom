/**
 * @format
 */

import { AppRegistry } from 'react-native';
import notifee from '@notifee/react-native';
import App from './App';
import { name as appName } from './app.json';
import { handleMedicineReminderExpiryEvent } from './src/utils/reminders';

notifee.onBackgroundEvent(handleMedicineReminderExpiryEvent);

AppRegistry.registerComponent(appName, () => App);
