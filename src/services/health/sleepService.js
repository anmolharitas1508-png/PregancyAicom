import {deleteRecord, getTimeMinutes, upsertRecord} from './recordService';

export const SLEEP_QUALITIES = ['Excellent', 'Good', 'Average', 'Poor'];

export const calculateSleepDurationMinutes = (startTime, wakeTime) => {
  const start = getTimeMinutes(startTime);
  const wake = getTimeMinutes(wakeTime);
  if (start === null || wake === null || start === wake) {
    return null;
  }
  return (wake - start + 24 * 60) % (24 * 60);
};

export const validateSleepRecord = record => {
  const durationMinutes = calculateSleepDurationMinutes(
    record.startTime,
    record.wakeTime,
  );
  if (
    durationMinutes === null ||
    !SLEEP_QUALITIES.includes(record.quality)
  ) {
    return {
      valid: false,
      error: 'Enter valid start and wake times and choose a sleep quality.',
    };
  }
  return {valid: true, durationMinutes};
};

export const formatSleepDuration = durationMinutes => {
  if (!Number.isInteger(durationMinutes) || durationMinutes < 0) {
    return '—';
  }
  const hours = Math.floor(durationMinutes / 60);
  const minutes = durationMinutes % 60;
  return `${hours}h ${minutes}m`;
};

export const saveSleepRecord = (records, record) =>
  upsertRecord(records, record);

export const removeSleepRecord = (records, id) => deleteRecord(records, id);
