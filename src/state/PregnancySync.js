import {useEffect, useRef} from 'react';
import {
  createPregnancy,
  findMatchingPregnancy,
  listPregnancies,
  pregnancyRequestFor,
} from '../services/api/pregnancyService';
import {newIdempotencyKey} from '../services/api/idempotency';
import {useAuth} from './AuthContext';
import {useHealthData} from './HealthDataContext';

// Creates the backend pregnancy (POST /pregnancies) once the user has a due
// date or last period saved on the phone, from onboarding, Baby Development
// or Tracking. The returned id is kept in `healthData.backendPregnancy` and
// used for file uploads. A pregnancy the account already has with the same
// date (after a reinstall, a new phone or a new sign-in) is reused rather
// than created again. If it fails (offline), it retries on the next
// launch or the next date change.
const PregnancySync = () => {
  const {user, backendUser} = useAuth();
  const {healthData, updateHealthData, hydrated} = useHealthData();
  const inFlight = useRef(false);
  // One key per account and date, so a retry never creates a second one.
  const attempt = useRef({id: '', key: ''});

  const request = pregnancyRequestFor(healthData);
  const requestKey = request ? JSON.stringify(request) : '';
  const linked = healthData.backendPregnancy;
  const linkedToThisUser = Boolean(linked?.id) && linked.userId === user?.uid;

  useEffect(() => {
    // Wait for the backend user (POST /auth/session) so the account exists.
    if (!hydrated || !user || !backendUser || !requestKey || linkedToThisUser) {
      return;
    }
    if (inFlight.current) {
      return;
    }
    inFlight.current = true;
    const uid = user.uid;
    const body = JSON.parse(requestKey);
    const attemptId = `${uid}:${requestKey}`;
    if (attempt.current.id !== attemptId) {
      attempt.current = {id: attemptId, key: newIdempotencyKey()};
    }
    const {key} = attempt.current;
    listPregnancies()
      // If the list fails, still create the pregnancy, as before.
      .catch(() => [])
      .then(
        existing =>
          findMatchingPregnancy(existing, body) || createPregnancy(body, key),
      )
      .then(pregnancy => {
        if (pregnancy?.id) {
          updateHealthData('backendPregnancy', {
            id: pregnancy.id,
            userId: uid,
          });
        }
      })
      .catch(error => {
        if (__DEV__) {
          console.log(
            `POST /pregnancies failed (${error?.status ?? '?'}): ${error?.message}`,
          );
        }
      })
      .finally(() => {
        inFlight.current = false;
      });
    // updateHealthData is recreated every render; the inputs above decide.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, user, backendUser, requestKey, linkedToThisUser]);

  return null;
};

export default PregnancySync;
