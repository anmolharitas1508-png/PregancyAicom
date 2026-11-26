import {deleteRecord, upsertRecord} from './recordService';

export const BLOOD_SUGAR_UNITS = ['mg/dL', 'mmol/L'];
export const BLOOD_SUGAR_READING_TYPES = [
  'Fasting',
  'Before Meal',
  '1 Hour After Meal',
  '2 Hours After Meal',
  'Random',
];

export const validateBloodSugarRecord = ({value, unit, readingType}) => {
  const numericValue = Number(value);
  if (
    !Number.isFinite(numericValue) ||
    numericValue <= 0 ||
    !BLOOD_SUGAR_UNITS.includes(unit) ||
    !BLOOD_SUGAR_READING_TYPES.includes(readingType)
  ) {
    return {
      valid: false,
      error: 'Enter a positive reading, a supported unit, and a reading type.',
    };
  }
  return {
    valid: true,
    value: {
      value: Math.round(numericValue * 10) / 10,
      unit,
      valueMmolL:
        unit === 'mg/dL'
          ? Math.round((numericValue / 18.0182) * 100) / 100
          : Math.round(numericValue * 100) / 100,
      readingType,
    },
  };
};

export const saveBloodSugarRecord = (records, record) =>
  upsertRecord(records, record);

export const removeBloodSugarRecord = (records, id) =>
  deleteRecord(records, id);
