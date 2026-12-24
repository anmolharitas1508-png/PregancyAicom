import {toStorageDate} from '../../utils/healthDates';
import {apiRequest} from './apiClient';

// Send the same key when retrying, so the pregnancy is not created twice.
export const createPregnancy = (
  {dueDate, lastMenstrualPeriod},
  idempotencyKey,
) =>
  apiRequest('/pregnancies', {
    method: 'POST',
    body: {
      ...(dueDate ? {due_date: dueDate} : {}),
      ...(lastMenstrualPeriod
        ? {last_menstrual_period: lastMenstrualPeriod}
        : {}),
    },
    ...(idempotencyKey ? {headers: {'Idempotency-Key': idempotencyKey}} : {}),
  });

// GET /pregnancies: the signed-in user's pregnancies, for the pregnancy
// switcher and the documents screen. Always resolves to an array.
export const listPregnancies = async () => {
  const data = await apiRequest('/pregnancies');
  return Array.isArray(data?.items) ? data.items : [];
};

// The pregnancy in `pregnancies` that has the date this phone would send in
// POST /pregnancies, so an existing one is reused rather than duplicated.
export const findMatchingPregnancy = (pregnancies, request) => {
  if (!request || !Array.isArray(pregnancies)) {
    return null;
  }
  return (
    pregnancies.find(item =>
      request.lastMenstrualPeriod
        ? item?.last_menstrual_period === request.lastMenstrualPeriod
        : item?.due_date === request.dueDate,
    ) || null
  );
};

export const pregnancyRequestFor = healthData => {

  const lmp = toStorageDate(healthData?.pregnancyLmpDate);
  const dueDate = toStorageDate(healthData?.pregnancyDueDate);
  if (healthData?.pregnancyDatingMethod === 'lmp' && lmp) {
    return {lastMenstrualPeriod: lmp};
  }
  return dueDate ? {dueDate} : lmp ? {lastMenstrualPeriod: lmp} : null;
};
