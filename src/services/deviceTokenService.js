import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { registerDevice, unregisterDevice } from './api/deviceService';

const DEVICE_IDS_KEY = '@PregancyAico/fcm-device-ids';
let operations = Promise.resolve();

const serialize = operation => {
  const result = operations.then(operation);
  operations = result.catch(() => {});
  return result;
};

const storedDeviceIds = async () => {
  const value = await AsyncStorage.getItem(DEVICE_IDS_KEY);
  if (!value) {
    return [];
  }
  const parsed = JSON.parse(value);
  if (!Array.isArray(parsed) || parsed.some(id => typeof id !== 'string')) {
    throw new Error('Stored FCM device registration is invalid.');
  }
  return [...new Set(parsed)];
};

const saveDeviceIds = ids =>
  ids.length
    ? AsyncStorage.setItem(DEVICE_IDS_KEY, JSON.stringify(ids))
    : AsyncStorage.removeItem(DEVICE_IDS_KEY);

const deleteDeviceIfPresent = async deviceId => {
  try {
    await unregisterDevice(deviceId);
  } catch (error) {
    if (error?.status !== 404) {
      throw error;
    }
  }
};

export const registerFcmDeviceToken = token =>
  serialize(async () => {
    if (typeof token !== 'string' || !token) {
      throw new Error('FCM did not provide a device token.');
    }
    if (Platform.OS !== 'ios' && Platform.OS !== 'android') {
      throw new Error('FCM device registration is only supported on mobile.');
    }

    const previousIds = await storedDeviceIds();
    const result = await registerDevice({ token, platform: Platform.OS });
    if (typeof result?.id !== 'string' || !result.id) {
      throw new Error('The server did not return a device ID.');
    }

    let remainingIds = [...new Set([...previousIds, result.id])];
    await saveDeviceIds(remainingIds);
    let cleanupError;
    for (const deviceId of previousIds) {
      if (deviceId === result.id) {
        continue;
      }
      try {
        await deleteDeviceIfPresent(deviceId);
        remainingIds = remainingIds.filter(id => id !== deviceId);
        await saveDeviceIds(remainingIds);
      } catch (error) {
        cleanupError = cleanupError || error;
      }
    }
    if (cleanupError) {
      throw cleanupError;
    }
    return result.id;
  });

export const unregisterFcmDevice = () =>
  serialize(async () => {
    let remainingIds = await storedDeviceIds();
    let cleanupError;
    for (const deviceId of remainingIds) {
      try {
        await deleteDeviceIfPresent(deviceId);
        remainingIds = remainingIds.filter(id => id !== deviceId);
        await saveDeviceIds(remainingIds);
      } catch (error) {
        cleanupError = cleanupError || error;
      }
    }
    if (cleanupError) {
      throw cleanupError;
    }
  });
