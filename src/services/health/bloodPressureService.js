import {deleteRecord, upsertRecord} from './recordService';

export const validateBloodPressureRecord = ({
  systolic,
  diastolic,
  pulse,
}) => {
  const systolicValue = Number(systolic);
  const diastolicValue = Number(diastolic);
  const pulseValue = pulse === '' || pulse == null ? null : Number(pulse);

  if (
    !Number.isInteger(systolicValue) ||
    systolicValue < 50 ||
    systolicValue > 300 ||
    !Number.isInteger(diastolicValue) ||
    diastolicValue < 30 ||
    diastolicValue > 200 ||
    systolicValue <= diastolicValue
  ) {
    return {valid: false, error: 'Enter valid systolic and diastolic values.'};
  }
  if (
    pulseValue !== null &&
    (!Number.isInteger(pulseValue) || pulseValue < 30 || pulseValue > 250)
  ) {
    return {valid: false, error: 'Enter a valid pulse rate or leave it blank.'};
  }

  return {
    valid: true,
    value: {
      systolic: systolicValue,
      diastolic: diastolicValue,
      pulse: pulseValue,
    },
  };
};

export const classifyBloodPressure = ({systolic, diastolic}) => {
  if (systolic >= 160 || diastolic >= 110) {
    return 'urgent';
  }
  if (systolic >= 140 || diastolic >= 90) {
    return 'prompt';
  }
  return null;
};

export const getBloodPressureMessage = classification => {
  if (classification === 'urgent') {
    return 'This reading is at or above 160 systolic or 110 diastolic. Seek immediate medical assessment from your maternity care team or local emergency service.';
  }
  if (classification === 'prompt') {
    return 'This reading is at or above 140 systolic or 90 diastolic. Contact your maternity care provider promptly.';
  }
  return null;
};

export const saveBloodPressureRecord = (records, record) =>
  upsertRecord(records, record);

export const removeBloodPressureRecord = (records, id) =>
  deleteRecord(records, id);
