import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {Alert} from 'react-native';
import {getCycleSummary} from '../utils/healthDates';
import {useAuth} from './AuthContext';
import {
  createProfileStore,
  DEFAULT_USER_TYPE,
  migrateStoredHealthData,
  updateProfileStore,
} from '../utils/profileHealthData';
import {
  cancelPeriodReminders,
  schedulePeriodReminders,
} from '../utils/reminders';

// Health data is kept per signed-in account, so a new account on the same
// phone starts empty (and goes through onboarding) instead of seeing the
// previous user's data. Older builds used one shared key: LEGACY_STORAGE_KEY.
const LEGACY_STORAGE_KEY = '@pregnancy_aico/health_data';
export const healthDataKeyFor = uid => `${LEGACY_STORAGE_KEY}/${uid}`;

// The shared data from older builds belongs to whoever filled it in. Hand it
// to this account only if the email saved with it matches; otherwise leave
// it for its owner.
const legacyDataBelongsTo = (savedValue, email) => {
  if (!email) {
    return false;
  }
  try {
    const {profiles} = migrateStoredHealthData(savedValue);
    return Object.values(profiles).some(
      profile =>
        profile.accountEmail &&
        profile.accountEmail.toLowerCase() === email.toLowerCase(),
    );
  } catch {
    return false;
  }
};

const loadSavedHealthData = async (uid, email) => {
  const saved = await AsyncStorage.getItem(healthDataKeyFor(uid));
  if (saved) {
    return saved;
  }
  const legacy = await AsyncStorage.getItem(LEGACY_STORAGE_KEY);
  if (legacy && legacyDataBelongsTo(legacy, email)) {
    await AsyncStorage.setItem(healthDataKeyFor(uid), legacy);
    await AsyncStorage.removeItem(LEGACY_STORAGE_KEY);
    return legacy;
  }
  return null;
};

const HealthDataContext = createContext(null);

export const HealthDataProvider = ({children}) => {
  const {user} = useAuth();
  const uid = user?.uid || null;
  const email = user?.email || '';
  const [activeUserType, setActiveUserType] = useState(DEFAULT_USER_TYPE);
  const [profiles, setProfiles] = useState(() => createProfileStore());
  // Whose data is in state: undefined until the first load, null when
  // signed out. Data is "hydrated" only when it belongs to the current user.
  const [loadedUid, setLoadedUid] = useState(undefined);
  const hydrated = loadedUid === uid;
  const [persistenceAvailable, setPersistenceAvailable] = useState(true);
  const saveQueue = useRef(Promise.resolve());
  const clearingData = useRef(false);

  useEffect(() => {
    let cancelled = false;
    const loadHealthData = async () => {
      let nextProfiles = createProfileStore();
      try {
        const savedData = uid ? await loadSavedHealthData(uid, email) : null;
        if (savedData) {
          nextProfiles = migrateStoredHealthData(savedData).profiles;
        }
        if (!cancelled) {
          setPersistenceAvailable(true);
        }
      } catch (error) {
        if (!cancelled) {
          setPersistenceAvailable(false);
          Alert.alert(
            'Could not load saved data',
            error instanceof Error
              ? error.message
              : 'Please restart the app and try again.',
          );
        }
      }
      if (!cancelled) {
        clearingData.current = false;
        setActiveUserType(DEFAULT_USER_TYPE);
        setProfiles(nextProfiles);
        setLoadedUid(uid);
      }
    };

    loadHealthData();
    return () => {
      cancelled = true;
    };
    // Reload only when the signed-in account changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid]);

  useEffect(() => {
    if (!hydrated || !uid || !persistenceAvailable || clearingData.current) {
      return;
    }

    const storageKey = healthDataKeyFor(uid);
    const savedData = JSON.stringify({activeUserType, profiles});
    saveQueue.current = saveQueue.current
      .then(() => AsyncStorage.setItem(storageKey, savedData))
      .catch(error => {
        setPersistenceAvailable(false);
        Alert.alert(
          'Could not save data',
          error instanceof Error
            ? error.message
            : 'Please check your device storage.',
        );
      });
  }, [activeUserType, hydrated, persistenceAvailable, profiles, uid]);

  const activeProfile = profiles[activeUserType];

  useEffect(() => {
    if (!hydrated) {
      return;
    }

    const syncPeriodReminders = async () => {
      try {
        const canTrackPeriods = ['teenager', 'ttc'].includes(activeUserType);
        if (!canTrackPeriods || !activeProfile.periodReminderDays.length) {
          await cancelPeriodReminders();
          return;
        }

        const cycle = getCycleSummary(
          activeProfile.periods,
          activeProfile.cycleLength,
        );
        await schedulePeriodReminders(
          cycle.nextPeriod,
          activeProfile.periodReminderDays,
          activeProfile.periodReminderTime,
        );
      } catch (error) {
        Alert.alert(
          'Period reminder unavailable',
          error instanceof Error ? error.message : 'Could not schedule reminders.',
        );
      }
    };

    syncPeriodReminders();
  }, [activeProfile, activeUserType, hydrated]);

  const healthData = {...activeProfile, userType: activeUserType};

  const updateHealthData = (key, value) => {
    clearingData.current = false;
    setPersistenceAvailable(true);
    if (key === 'userType') {
      setActiveUserType(DEFAULT_USER_TYPE);
      return;
    }
    setProfiles(current =>
      updateProfileStore(current, activeUserType, key, value),
    );
  };

  const clearHealthData = async () => {
    clearingData.current = true;
    setPersistenceAvailable(false);
    await saveQueue.current;
    if (uid) {
      await AsyncStorage.removeItem(healthDataKeyFor(uid));
    }
    setActiveUserType(DEFAULT_USER_TYPE);
    setProfiles(createProfileStore());
  };

  return (
    <HealthDataContext.Provider
      value={{
        healthData,
        updateHealthData,
        clearHealthData,
        hydrated,
      }}>
      {children}
    </HealthDataContext.Provider>
  );
};

export const useHealthData = () => {
  const context = useContext(HealthDataContext);
  if (!context) {
    throw new Error('useHealthData must be used inside HealthDataProvider.');
  }
  return context;
};
