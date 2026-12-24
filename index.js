/**
 * @format
 */

import { AppRegistry } from 'react-native';
import notifee from '@notifee/react-native';
import App from './App';
import { name as appName } from './app.json';
import { handleNotificationEvent } from './src/notifications/notificationNavigation';
import { registerBackgroundPushHandler } from './src/notifications/pushMessages';

// Medicine-period expiry, delivery history and taps while in the background.
notifee.onBackgroundEvent(handleNotificationEvent);

// Data-only pushes that arrive while the app is in the background or closed.
registerBackgroundPushHandler();

AppRegistry.registerComponent(appName, () => App);
