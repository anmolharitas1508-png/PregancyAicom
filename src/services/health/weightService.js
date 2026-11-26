import {deleteRecord, upsertRecord} from './recordService';

export const validateWeightKg = value => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 1 || parsed > 300) {
    return {valid: false, value: null};
  }
  return {valid: true, value: Math.round(parsed * 10) / 10};
};

export const getWeightGainKg = (prePregnancyWeightKg, currentWeightKg) => {
  if (
    !Number.isFinite(prePregnancyWeightKg) ||
    !Number.isFinite(currentWeightKg)
  ) {
    return null;
  }
  return Math.round((currentWeightKg - prePregnancyWeightKg) * 10) / 10;
};

export const saveWeightRecord = (records, record) =>
  upsertRecord(records, record);

export const removeWeightRecord = (records, id) => deleteRecord(records, id);
