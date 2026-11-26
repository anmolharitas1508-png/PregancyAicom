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
import {
  createProfileStore,
  DEFAULT_USER_TYPE,
  migrateStoredHealthData,
  mergePregnancyQuestionnaire,
  updateProfileStore,
} from '../utils/profileHealthData';
import {
  cancelPeriodReminders,
  schedulePeriodReminders,
} from '../utils/reminders';

const STORAGE_KEY = '@pregnancy_aico/health_data';

const HealthDataContext = createContext(null);

export const HealthDataProvider = ({children}) => {
  const [activeUserType, setActiveUserType] = useState(DEFAULT_USER_TYPE);
  const [profiles, setProfiles] = useState(() => createProfileStore());
  const [hydrated, setHydrated] = useState(false);
  const [persistenceAvailable, setPersistenceAvailable] = useState(true);
  const saveQueue = useRef(Promise.resolve());
  const clearingData = useRef(false);

  useEffect(() => {
    const loadHealthData = async () => {
      try {
        const savedData = await AsyncStorage.getItem(STORAGE_KEY);
        if (savedData) {
          const storedProfiles = migrateStoredHealthData(savedData);
          setActiveUserType(DEFAULT_USER_TYPE);
          setProfiles(storedProfiles.profiles);
        }
      } catch (error) {
        setPersistenceAvailable(false);
        Alert.alert(
          'Could not load saved data',
          error instanceof Error
            ? error.message
            : 'Please restart the app and try again.',
        );
      } finally {
        setHydrated(true);
      }
    };

    loadHealthData();
  }, []);

  useEffect(() => {
    if (!hydrated || !persistenceAvailable || clearingData.current) {
      return;
    }

    const savedData = JSON.stringify({activeUserType, profiles});
    saveQueue.current = saveQueue.current
      .then(() => AsyncStorage.setItem(STORAGE_KEY, savedData))
      .catch(error => {
        setPersistenceAvailable(false);
        Alert.alert(
          'Could not save data',
          error instanceof Error
            ? error.message
            : 'Please check your device storage.',
        );
      });
  }, [activeUserType, hydrated, persistenceAvailable, profiles]);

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

  const persistProfiles = async updatedProfiles => {
    const serializedData = JSON.stringify({
      activeUserType,
      profiles: updatedProfiles,
    });
    const queuedSave = saveQueue.current
      .catch(() => undefined)
      .then(() => AsyncStorage.setItem(STORAGE_KEY, serializedData));
    saveQueue.current = queuedSave.catch(() => {
      setPersistenceAvailable(false);
    });
    await queuedSave;
    setProfiles(updatedProfiles);
    setPersistenceAvailable(true);
  };

  const savePregnancyQuestionnaireDraft = async (
    answers,
    questionIndex,
    account = {},
  ) => {
    if (!hydrated) {
      throw new Error('Profile data is still loading. Please try again.');
    }

    const currentProfile = profiles[activeUserType];
    if (currentProfile.pregnancyQuestionnaireCompleted) {
      return;
    }
    const updatedProfiles = {
      ...profiles,
      [activeUserType]: {
        ...currentProfile,
        pregnancyQuestionnaireDraft: {
          answers,
          questionIndex,
          account: {
            name: account.name || currentProfile.displayName,
            email: account.email || currentProfile.accountEmail,
          },
          updatedAt: new Date().toISOString(),
        },
      },
    };
    clearingData.current = false;
    await persistProfiles(updatedProfiles);
  };

  const savePregnancyQuestionnaire = async (answers, account) => {
    if (!hydrated) {
      throw new Error('Profile data is still loading. Please try again.');
    }

    clearingData.current = false;
    const updatedProfile = mergePregnancyQuestionnaire(
      profiles[activeUserType],
      answers,
      account,
    );
    const updatedProfiles = {
      ...profiles,
      [activeUserType]: updatedProfile,
    };
    await persistProfiles(updatedProfiles);
  };

  const clearHealthData = async () => {
    clearingData.current = true;
    setPersistenceAvailable(false);
    await saveQueue.current;
    await AsyncStorage.removeItem(STORAGE_KEY);
    setActiveUserType(DEFAULT_USER_TYPE);
    setProfiles(createProfileStore());
  };

  return (
    <HealthDataContext.Provider
      value={{
        healthData,
        updateHealthData,
        savePregnancyQuestionnaireDraft,
        savePregnancyQuestionnaire,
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
