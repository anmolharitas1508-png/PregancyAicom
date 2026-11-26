import {deleteRecord, sortRecordsNewestFirst, upsertRecord} from '../health/recordService';
import {parseDate} from '../../utils/healthDates';

export const MEDICAL_NOTE_CATEGORIES = [
  'Doctor instructions',
  'Allergy information',
  'Previous pregnancy history',
  'Medical advice',
  'Questions for next appointment',
  'Other',
];

export const validateMedicalNote = note => {
  if (!note.title?.trim() || !note.content?.trim()) {
    return {valid: false, error: 'Enter a note title and details.'};
  }
  if (!MEDICAL_NOTE_CATEGORIES.includes(note.category)) {
    return {valid: false, error: 'Choose a note category.'};
  }
  if (!parseDate(note.date)) {
    return {valid: false, error: 'Choose a valid note date.'};
  }
  return {valid: true};
};

export const filterMedicalNotes = (notes, query) => {
  const normalizedQuery = (query || '').trim().toLowerCase();
  return sortRecordsNewestFirst(notes).filter(
    note =>
      !normalizedQuery ||
      [note.title, note.content, note.category]
        .join(' ')
        .toLowerCase()
        .includes(normalizedQuery),
  );
};

export const saveMedicalNote = (notes, note) =>
  upsertRecord(notes, note);

export const removeMedicalNote = (notes, id) => deleteRecord(notes, id);
