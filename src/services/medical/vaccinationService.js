import {deleteRecord, upsertRecord} from '../health/recordService';
import {parseDate} from '../../utils/healthDates';

export const validateVaccinationRecord = record => {
  if (!record.name?.trim()) {
    return {valid: false, error: 'Enter the vaccine name provided by your doctor.'};
  }
  if (
    record.recommendedDate &&
    !parseDate(record.recommendedDate)
  ) {
    return {valid: false, error: 'Choose a valid recommended date.'};
  }
  if (record.actualDate && !parseDate(record.actualDate)) {
    return {valid: false, error: 'Choose a valid vaccination date.'};
  }
  if (!record.recommendedDate && !record.actualDate) {
    return {
      valid: false,
      error: 'Enter a doctor-provided recommended date or actual date.',
    };
  }
  return {valid: true};
};

export const saveVaccinationRecord = (records, record) =>
  upsertRecord(records, record);

export const removeVaccinationRecord = (records, id) =>
  deleteRecord(records, id);
