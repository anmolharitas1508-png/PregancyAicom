import {deleteRecord, upsertRecord} from './recordService';

export const PREGNANCY_SYMPTOMS = [
  'Nausea',
  'Vomiting',
  'Headache',
  'Severe headache',
  'Back pain',
  'Cramps',
  'Fatigue',
  'Swelling',
  'Heartburn',
  'Dizziness',
  'Constipation',
  'Bleeding',
  'Severe abdominal pain',
  'Vision changes',
  'Chest pain',
  'Difficulty breathing',
  'Fainting',
  'Fluid leakage',
  'Reduced baby movements',
  'Other',
];

const URGENT_PHRASES = [
  'bleeding',
  'severe abdominal pain',
  'severe headache',
  'vision changes',
  'chest pain',
  'difficulty breathing',
  'fainting',
  'fluid leakage',
  'reduced baby movements',
];

export const validateSymptomRecord = ({symptoms, severity}) => {
  if (
    !Array.isArray(symptoms) ||
    symptoms.length === 0 ||
    !['Mild', 'Moderate', 'Severe'].includes(severity)
  ) {
    return {
      valid: false,
      error: 'Choose at least one symptom and a severity.',
    };
  }
  return {valid: true};
};

export const getUrgentSymptoms = symptoms =>
  (Array.isArray(symptoms) ? symptoms : []).filter(symptom => {
    const normalized = symptom.toLowerCase();
    return URGENT_PHRASES.some(phrase => normalized.includes(phrase));
  });

export const shouldEscalateSevereHeadache = (symptoms, severity) =>
  severity === 'Severe' &&
  (Array.isArray(symptoms) ? symptoms : []).some(
    symptom => symptom.toLowerCase() === 'headache',
  );

export const saveSymptomRecord = (records, record) =>
  upsertRecord(records, record);

export const removeSymptomRecord = (records, id) =>
  deleteRecord(records, id);
