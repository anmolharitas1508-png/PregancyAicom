import {deleteRecord, upsertRecord} from './recordService';

export const validateWaterAmount = amountMl => {
  const parsed = Number(amountMl);
  return Number.isInteger(parsed) && parsed > 0 && parsed <= 5000
    ? {valid: true, value: parsed}
    : {valid: false, error: 'Enter an amount from 1 to 5,000 ml.'};
};

export const validateWaterGoal = goalMl => {
  const parsed = Number(goalMl);
  return Number.isInteger(parsed) && parsed >= 100 && parsed <= 10000
    ? {valid: true, value: parsed}
    : {valid: false, error: 'Enter a personal goal from 100 to 10,000 ml.'};
};

export const getWaterTotal = (entries, date) =>
  (Array.isArray(entries) ? entries : [])
    .filter(entry => entry.date === date)
    .reduce((total, entry) => total + (Number(entry.amountMl) || 0), 0);

export const saveWaterRecord = (records, record) =>
  upsertRecord(records, record);

export const removeWaterRecord = (records, id) => deleteRecord(records, id);
