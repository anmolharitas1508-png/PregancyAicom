import {deleteRecord, upsertRecord} from './recordService';

export const PREGNANCY_MOODS = [
  {id: 'happy', label: 'Happy', emoji: '😊'},
  {id: 'calm', label: 'Calm', emoji: '😌'},
  {id: 'excited', label: 'Excited', emoji: '🤗'},
  {id: 'neutral', label: 'Neutral', emoji: '😐'},
  {id: 'sad', label: 'Sad', emoji: '😔'},
  {id: 'anxious', label: 'Anxious', emoji: '😟'},
  {id: 'stressed', label: 'Stressed', emoji: '😣'},
  {id: 'irritated', label: 'Irritated', emoji: '😤'},
];

export const validateMoodRecord = mood =>
  PREGNANCY_MOODS.some(option => option.id === mood);

export const containsImmediateSelfHarmConcern = text =>
  /\b(self[- ]?harm|suicid(e|al)|hurt myself|kill myself|end my life)\b/i.test(
    text || '',
  );

export const saveMoodRecord = (records, record) =>
  upsertRecord(records, record);

export const removeMoodRecord = (records, id) => deleteRecord(records, id);
