import {deleteRecord, upsertRecord} from '../health/recordService';
import {parseDate} from '../../utils/healthDates';

export const MEDICINE_FREQUENCIES = [
  {id: 'daily', label: 'Daily'},
  {id: 'weekly', label: 'Weekly'},
  {id: 'custom', label: 'Custom days'},
];

const isValidTime = value =>
  /^(?:[01]\d|2[0-3]):[0-5]\d$|^(?:0?[1-9]|1[0-2]):[0-5]\d\s?(?:AM|PM)$/i.test(
    value || '',
  );

export const validateMedicineSchedule = medicine => {
  if (!medicine.name?.trim()) {
    return {valid: false, error: 'Enter the medicine name.'};
  }
  if (!medicine.dosage?.trim()) {
    return {
      valid: false,
      error: 'Enter the dosage exactly as prescribed by your care professional.',
    };
  }
  if (!parseDate(medicine.startDate) || !parseDate(medicine.endDate)) {
    return {valid: false, error: 'Choose valid start and end dates.'};
  }
  if (medicine.endDate < medicine.startDate) {
    return {valid: false, error: 'The end date must be on or after the start date.'};
  }
  if (!MEDICINE_FREQUENCIES.some(item => item.id === medicine.frequency)) {
    return {valid: false, error: 'Choose a valid frequency.'};
  }
  if (!isValidTime(medicine.time)) {
    return {valid: false, error: 'Enter a valid reminder time.'};
  }
  const daysOfWeek = Array.isArray(medicine.daysOfWeek)
    ? [...new Set(medicine.daysOfWeek)]
    : [];
  if (
    medicine.frequency !== 'daily' &&
    (!daysOfWeek.length ||
      (medicine.frequency === 'weekly' && daysOfWeek.length !== 1) ||
      daysOfWeek.some(day => !Number.isInteger(day) || day < 0 || day > 6))
  ) {
    return {
      valid: false,
      error:
        medicine.frequency === 'weekly'
          ? 'Choose one day of the week.'
          : 'Choose at least one valid day of the week.',
    };
  }
  return {
    valid: true,
    value: {
      ...medicine,
      name: medicine.name.trim(),
      dosage: medicine.dosage.trim(),
      instructions: (medicine.instructions || '').trim(),
      daysOfWeek:
        medicine.frequency === 'daily'
          ? [0, 1, 2, 3, 4, 5, 6]
          : daysOfWeek.sort((a, b) => a - b),
    },
  };
};

export const isMedicineScheduledOnDate = (medicine, dateIso) => {
  if (
    medicine.active === false ||
    !parseDate(dateIso) ||
    !parseDate(medicine.startDate) ||
    !parseDate(medicine.endDate) ||
    dateIso < medicine.startDate ||
    dateIso > medicine.endDate
  ) {
    return false;
  }
  if (medicine.frequency === 'daily' || !medicine.frequency) {
    return true;
  }
  const day = parseDate(dateIso).getUTCDay();
  return (medicine.daysOfWeek || []).includes(day);
};

export const getMedicineStatus = (medicineId, dailyLog = {}) => {
  const savedStatus = dailyLog.medicineStatusById?.[medicineId];
  if (['taken', 'skipped', 'pending'].includes(savedStatus)) {
    return savedStatus;
  }
  if ((dailyLog.takenMedicineIds || []).includes(medicineId)) {
    return 'taken';
  }
  if ((dailyLog.skippedMedicineIds || []).includes(medicineId)) {
    return 'skipped';
  }
  return 'pending';
};

export const saveMedicineRecord = (records, medicine) =>
  upsertRecord(records, medicine);

export const removeMedicineRecord = (records, id) => deleteRecord(records, id);
