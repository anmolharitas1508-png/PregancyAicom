import {deleteRecord, upsertRecord} from '../health/recordService';
import {parseDate} from '../../utils/healthDates';

export const validateUltrasoundRecord = record => {
  const week = Number(record.pregnancyWeek);
  if (!parseDate(record.date)) {
    return {valid: false, error: 'Choose a valid scan date.'};
  }
  if (!Number.isInteger(week) || week < 1 || week > 45) {
    return {valid: false, error: 'Enter a pregnancy week from 1 to 45.'};
  }
  if (!record.scanType?.trim()) {
    return {valid: false, error: 'Enter the scan type.'};
  }
  return {valid: true, value: {...record, pregnancyWeek: week}};
};

export const saveUltrasoundRecord = (records, record) =>
  upsertRecord(records, record);

export const removeUltrasoundRecord = (records, id) =>
  deleteRecord(records, id);
