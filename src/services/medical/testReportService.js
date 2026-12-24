import {deleteRecord, sortRecordsNewestFirst, upsertRecord} from '../health/recordService';
import {parseDate} from '../../utils/healthDates';

export const TEST_REPORT_CATEGORIES = [
  'Blood tests',
  'Urine tests',
  'Glucose tests',
  'Ultrasound',
  'Other pregnancy investigation',
];

const allowedExtensions = ['pdf', 'jpg', 'jpeg', 'png', 'heic', 'heif'];

export const validateMedicalAttachment = file => {
  const extension = file?.name?.split('.').pop()?.toLowerCase();
  const mimeType = (file?.mimeType || '').toLowerCase();
  if (
    !file?.uri ||
    (!allowedExtensions.includes(extension) &&
      !['application/pdf', 'image/jpeg', 'image/png', 'image/heic', 'image/heif'].includes(mimeType))
  ) {
    return {
      valid: false,
      error: 'Choose a PDF, JPG, PNG, or HEIC file.',
    };
  }
  return {valid: true};
};

export const validateTestReport = report => {
  if (!report.title?.trim()) {
    return {valid: false, error: 'Enter a report title.'};
  }
  if (!TEST_REPORT_CATEGORIES.includes(report.category)) {
    return {valid: false, error: 'Choose a test category.'};
  }
  if (!parseDate(report.date)) {
    return {valid: false, error: 'Choose a valid test date.'};
  }
  const attachment = validateMedicalAttachment(report.file);
  if (!attachment.valid) {
    return attachment;
  }
  return {valid: true};
};

export const filterTestReports = (reports, query, category) => {
  const normalizedQuery = (query || '').trim().toLowerCase();
  return sortRecordsNewestFirst(reports).filter(report => {
    const categoryMatches = !category || report.category === category;
    const queryMatches =
      !normalizedQuery ||
      [report.title, report.category, report.facility, report.notes]
        .join(' ')
        .toLowerCase()
        .includes(normalizedQuery);
    return categoryMatches && queryMatches;
  });
};

export const saveTestReport = (records, report) =>
  upsertRecord(records, report);

export const removeTestReport = (records, id) => deleteRecord(records, id);
