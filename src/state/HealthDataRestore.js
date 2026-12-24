import {useEffect, useRef} from 'react';
import {getOnboardingSteps} from '../services/api/onboardingService';
import {listPregnancies} from '../services/api/pregnancyService';
import {healthFieldsFromOnboardingSteps} from '../utils/onboardingHealthData';
import {toStorageDate} from '../utils/healthDates';
import {useAuth} from './AuthContext';
import {useHealthData} from './HealthDataContext';

const PREGNANCY_KEYS = [
  'pregnancyDueDate',
  'pregnancyLmpDate',
  'pregnancyDatingMethod',
];

const isEmpty = value => value == null || value === '';

// The fields from the backend that are still empty on this phone. Pregnancy
// dates move as one group, and only when the phone has neither date, so a
// date the user changed here is never replaced.
export const missingHealthFields = (healthData, fromBackend) => {
  const fields = {};
  const hasPregnancyDate =
    !isEmpty(healthData?.pregnancyDueDate) ||
    !isEmpty(healthData?.pregnancyLmpDate);
  Object.entries(fromBackend || {}).forEach(([key, value]) => {
    if (isEmpty(value)) {
      return;
    }
    if (PREGNANCY_KEYS.includes(key)) {
      if (!hasPregnancyDate) {
        fields[key] = value;
      }
    } else if (isEmpty(healthData?.[key])) {
      fields[key] = value;
    }
  });
  return fields;
};

// The pregnancy dates of the newest pregnancy on the account.
export const pregnancyFieldsFrom = pregnancies => {
  const latest = [...(pregnancies || [])].sort((a, b) =>
    String(b?.created_at || '').localeCompare(String(a?.created_at || '')),
  )[0];
  const lmp = toStorageDate(latest?.last_menstrual_period);
  const dueDate = toStorageDate(latest?.due_date);
  if (lmp) {
    return {
      pregnancyLmpDate: lmp,
      pregnancyDatingMethod: 'lmp',
      ...(dueDate ? {pregnancyDueDate: dueDate} : {}),
    };
  }
  return dueDate
    ? {pregnancyDueDate: dueDate, pregnancyDatingMethod: 'doctor'}
    : {};
};

// Home and Profile read the health data kept on the phone, but sign-up
// details (due date, height, weight, date of birth) are saved on the
// backend. After a sign-in on a new phone, a reinstall or cleared data, the
// phone has none of them: copy them back once per sign-in, filling only
// fields that are empty here.
const HealthDataRestore = () => {
  const {user, backendUser, onboardingStatus} = useAuth();
  const {healthData, updateHealthData, hydrated} = useHealthData();
  const restoredFor = useRef(null);
  const healthDataRef = useRef(healthData);
  healthDataRef.current = healthData;
  const updateRef = useRef(updateHealthData);
  updateRef.current = updateHealthData;

  const uid = user?.uid || null;
  // The onboarding screen copies answers itself while it is open.
  const ready =
    hydrated && Boolean(uid) && Boolean(backendUser) && onboardingStatus?.completed;

  useEffect(() => {
    if (!ready || restoredFor.current === uid) {
      return;
    }
    restoredFor.current = uid;
    let cancelled = false;
    let finished = false;

    const restore = async () => {
      let fromBackend = {};
      try {
        const response = await getOnboardingSteps();
        fromBackend = healthFieldsFromOnboardingSteps(response?.steps || []);
      } catch (error) {
        if (__DEV__) {
          console.log(
            `GET /onboarding/steps (restore) failed (${error?.status ?? '?'}):`,
            error?.message,
          );
        }
      }
      if (!fromBackend.pregnancyDueDate && !fromBackend.pregnancyLmpDate) {
        try {
          fromBackend = {
            ...fromBackend,
            ...pregnancyFieldsFrom(await listPregnancies()),
          };
        } catch {
          // Offline: tried again on the next sign-in.
        }
      }
      if (backendUser?.date_of_birth && !fromBackend.dateOfBirth) {
        fromBackend.dateOfBirth = backendUser.date_of_birth;
      }
      if (cancelled) {
        return;
      }
      const fields = missingHealthFields(healthDataRef.current, fromBackend);
      Object.entries(fields).forEach(([key, value]) =>
        updateRef.current(key, value),
      );
      finished = true;
    };

    restore();
    return () => {
      cancelled = true;
      // Stopped before it finished: try again when ready.
      if (!finished) {
        restoredFor.current = null;
      }
    };
    // Once per signed-in account, when everything has loaded.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, uid]);

  useEffect(() => {
    if (!uid) {
      restoredFor.current = null;
    }
  }, [uid]);

  return null;
};

export default HealthDataRestore;
