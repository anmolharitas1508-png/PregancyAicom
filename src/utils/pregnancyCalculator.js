import {
  addDays,
  formatUtcDate,
  getPregnancyProgress,
  parseDate,
} from './healthDates';

export const PREGNANCY_DATING_METHODS = ['lmp', 'doctor', 'ultrasound'];
export const PREGNANCY_DURATION_DAYS = 280;

export const getPregnancyDueDate = pregnancyData => {
  const method = PREGNANCY_DATING_METHODS.includes(
    pregnancyData?.pregnancyDatingMethod,
  )
    ? pregnancyData.pregnancyDatingMethod
    : 'doctor';

  if (method === 'lmp') {
    const lmpDate = parseDate(pregnancyData?.pregnancyLmpDate);
    return lmpDate ? addDays(lmpDate, PREGNANCY_DURATION_DAYS) : null;
  }

  return parseDate(pregnancyData?.pregnancyDueDate);
};

export const calculatePregnancyProgress = (
  pregnancyData,
  today = new Date(),
) => {
  const dueDate = getPregnancyDueDate(pregnancyData);
  if (!dueDate) {
    return null;
  }

  const progress = getPregnancyProgress(formatUtcDate(dueDate), today);
  return progress
    ? {
        ...progress,
        datingMethod: PREGNANCY_DATING_METHODS.includes(
          pregnancyData?.pregnancyDatingMethod,
        )
          ? pregnancyData.pregnancyDatingMethod
          : 'doctor',
      }
    : null;
};
