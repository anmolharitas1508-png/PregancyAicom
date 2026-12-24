import {toStorageDate} from './healthDates';
import {
  createDefaultNotificationPreferences,
  normalizeNotificationPreferences,
} from '../notifications/notificationPreferences';

export const DEFAULT_USER_TYPE = 'pregnant';

export const USER_TYPES = ['teenager', 'ttc', 'pregnant', 'postpartum'];

export const createEmptyProfileData = () => ({
  displayName: '',
  accountEmail: '',
  dateOfBirth: '',
  weightKg: null,
  heightCm: null,
  pregnancyQuestionnaire: null,
  pregnancyQuestionnaireCompleted: false,
  pregnancyQuestionnaireCompletedAt: '',
  pregnancyQuestionnaireDraft: null,
  periodRegularity: '',
  cycleFeeling: '',
  termsAccepted: false,
  healthDataConsent: false,
  cycleLength: 28,
  periodDurationDays: 5,
  periodReminderDays: [],
  periodReminderTime: '09:00 AM',
  periods: [],
  pregnancyDueDate: '',
  pregnancyLmpDate: '',
  pregnancyDatingMethod: 'doctor',
  // {id, userId} from POST /pregnancies; null until created.
  backendPregnancy: null,
  postpartumStartDate: '',
  weightLogs: [],
  prePregnancyWeightKg: null,
  bloodPressureLogs: [],
  bloodSugarLogs: [],
  bloodSugarTargets: '',
  symptomLogs: [],
  // Red-flag safety feature: who to call, and every red/amber alert shown.
  emergencyContacts: {doctorName: '', doctorPhone: '', hospitalName: '', family: []},
  safetyEvents: [],
  moodLogs: [],
  waterEntries: [],
  waterGoalMl: null,
  sleepLogs: [],
  pregnancyJournalEntries: [],
  appointments: [],
  ultrasoundRecords: [],
  pregnancyTests: [],
  testReports: [],
  medicines: [],
  vaccinationRecords: [],
  medicalNotes: [],
  postpartumLogs: [],
  dailyLogs: {},
  dailyTasks: {},
  notificationPreferences: createDefaultNotificationPreferences(),
});

export const normalizeUserType = userType => {
  if (userType === 'woman') {
    return 'ttc';
  }
  return USER_TYPES.includes(userType) ? userType : DEFAULT_USER_TYPE;
};

const isRecord = value =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const stringOr = (value, fallback = '') =>
  typeof value === 'string' ? value : fallback;

export const MAX_FAMILY_CONTACTS = 3;

export const normalizeEmergencyContacts = value => {
  const data = isRecord(value) ? value : {};
  return {
    doctorName: stringOr(data.doctorName),
    doctorPhone: stringOr(data.doctorPhone),
    hospitalName: stringOr(data.hospitalName),
    family: (Array.isArray(data.family) ? data.family : [])
      .filter(isRecord)
      .slice(0, MAX_FAMILY_CONTACTS)
      .map(contact => ({
        name: stringOr(contact.name),
        phone: stringOr(contact.phone),
        relation: stringOr(contact.relation),
      })),
  };
};

export const normalizeProfileData = profileData => {
  const parsedData = isRecord(profileData) ? profileData : {};
  const defaults = createEmptyProfileData();
  const savedQuestionnaireDraft = parsedData.pregnancyQuestionnaireDraft;
  const pregnancyQuestionnaireDraft =
    isRecord(savedQuestionnaireDraft) &&
    isRecord(savedQuestionnaireDraft.answers)
      ? {
          answers: savedQuestionnaireDraft.answers,
          questionIndex:
            Number.isInteger(savedQuestionnaireDraft.questionIndex) &&
            savedQuestionnaireDraft.questionIndex >= 0
              ? savedQuestionnaireDraft.questionIndex
              : 0,
          account: isRecord(savedQuestionnaireDraft.account)
            ? {
                name:
                  typeof savedQuestionnaireDraft.account.name === 'string'
                    ? savedQuestionnaireDraft.account.name
                    : '',
                email:
                  typeof savedQuestionnaireDraft.account.email === 'string'
                    ? savedQuestionnaireDraft.account.email
                    : '',
              }
            : {},
          updatedAt:
            typeof savedQuestionnaireDraft.updatedAt === 'string'
              ? savedQuestionnaireDraft.updatedAt
              : '',
        }
      : defaults.pregnancyQuestionnaireDraft;

  return {
    ...defaults,
    ...parsedData,
    displayName:
      typeof parsedData.displayName === 'string'
        ? parsedData.displayName
        : defaults.displayName,
    accountEmail:
      typeof parsedData.accountEmail === 'string'
        ? parsedData.accountEmail
        : defaults.accountEmail,
    pregnancyQuestionnaire:
      isRecord(parsedData.pregnancyQuestionnaire)
        ? parsedData.pregnancyQuestionnaire
        : defaults.pregnancyQuestionnaire,
    pregnancyQuestionnaireCompleted:
      typeof parsedData.pregnancyQuestionnaireCompleted === 'boolean'
        ? parsedData.pregnancyQuestionnaireCompleted
        : defaults.pregnancyQuestionnaireCompleted,
    pregnancyQuestionnaireCompletedAt:
      typeof parsedData.pregnancyQuestionnaireCompletedAt === 'string'
        ? parsedData.pregnancyQuestionnaireCompletedAt
        : defaults.pregnancyQuestionnaireCompletedAt,
    pregnancyQuestionnaireDraft,
    // Older builds saved DD/MM/YYYY; convert to YYYY-MM-DD. If it is missing
    // (an older build could finish onboarding without saving the answers),
    // use the questionnaire draft.
    dateOfBirth:
      (typeof parsedData.dateOfBirth === 'string' &&
        (toStorageDate(parsedData.dateOfBirth) || parsedData.dateOfBirth)) ||
      toStorageDate(pregnancyQuestionnaireDraft?.answers?.dateOfBirth) ||
      defaults.dateOfBirth,
    weightKg:
      Number.isFinite(parsedData.weightKg) &&
      parsedData.weightKg >= 1 &&
      parsedData.weightKg <= 300
        ? parsedData.weightKg
        : defaults.weightKg,
    heightCm:
      Number.isFinite(parsedData.heightCm) &&
      parsedData.heightCm >= 50 &&
      parsedData.heightCm <= 250
        ? parsedData.heightCm
        : defaults.heightCm,
    periodRegularity: ['regular', 'irregular', 'unsure'].includes(
      parsedData.periodRegularity,
    )
      ? parsedData.periodRegularity
      : defaults.periodRegularity,
    cycleFeeling: ['before', 'during', 'after', 'unsure'].includes(
      parsedData.cycleFeeling,
    )
      ? parsedData.cycleFeeling
      : defaults.cycleFeeling,
    termsAccepted:
      typeof parsedData.termsAccepted === 'boolean'
        ? parsedData.termsAccepted
        : defaults.termsAccepted,
    healthDataConsent:
      typeof parsedData.healthDataConsent === 'boolean'
        ? parsedData.healthDataConsent
        : defaults.healthDataConsent,
    periodDurationDays:
      Number.isInteger(parsedData.periodDurationDays) &&
      parsedData.periodDurationDays >= 1 &&
      parsedData.periodDurationDays <= 10
        ? parsedData.periodDurationDays
        : defaults.periodDurationDays,
    periodReminderDays: Array.isArray(parsedData.periodReminderDays)
      ? parsedData.periodReminderDays.filter(day => [4, 7].includes(day))
      : defaults.periodReminderDays,
    periodReminderTime:
      typeof parsedData.periodReminderTime === 'string'
        ? parsedData.periodReminderTime
        : defaults.periodReminderTime,
    periods: Array.isArray(parsedData.periods) ? parsedData.periods : [],
    pregnancyDueDate:
      (typeof parsedData.pregnancyDueDate === 'string' &&
        (toStorageDate(parsedData.pregnancyDueDate) ||
          parsedData.pregnancyDueDate)) ||
      toStorageDate(pregnancyQuestionnaireDraft?.answers?.dueDate) ||
      defaults.pregnancyDueDate,
    pregnancyLmpDate:
      typeof parsedData.pregnancyLmpDate === 'string'
        ? parsedData.pregnancyLmpDate
        : defaults.pregnancyLmpDate,
    backendPregnancy:
      typeof parsedData.backendPregnancy?.id === 'string' &&
      typeof parsedData.backendPregnancy?.userId === 'string'
        ? {
            id: parsedData.backendPregnancy.id,
            userId: parsedData.backendPregnancy.userId,
          }
        : defaults.backendPregnancy,
    pregnancyDatingMethod: ['lmp', 'doctor', 'ultrasound'].includes(
      parsedData.pregnancyDatingMethod,
    )
      ? parsedData.pregnancyDatingMethod
      : defaults.pregnancyDatingMethod,
    weightLogs: Array.isArray(parsedData.weightLogs)
      ? parsedData.weightLogs
      : defaults.weightLogs,
    prePregnancyWeightKg:
      Number.isFinite(parsedData.prePregnancyWeightKg) &&
      parsedData.prePregnancyWeightKg >= 1 &&
      parsedData.prePregnancyWeightKg <= 300
        ? parsedData.prePregnancyWeightKg
        : defaults.prePregnancyWeightKg,
    bloodPressureLogs: Array.isArray(parsedData.bloodPressureLogs)
      ? parsedData.bloodPressureLogs
      : defaults.bloodPressureLogs,
    bloodSugarLogs: Array.isArray(parsedData.bloodSugarLogs)
      ? parsedData.bloodSugarLogs
      : defaults.bloodSugarLogs,
    bloodSugarTargets:
      typeof parsedData.bloodSugarTargets === 'string'
        ? parsedData.bloodSugarTargets
        : defaults.bloodSugarTargets,
    symptomLogs: Array.isArray(parsedData.symptomLogs)
      ? parsedData.symptomLogs
      : defaults.symptomLogs,
    emergencyContacts: normalizeEmergencyContacts(parsedData.emergencyContacts),
    safetyEvents: Array.isArray(parsedData.safetyEvents)
      ? parsedData.safetyEvents.filter(isRecord)
      : defaults.safetyEvents,
    moodLogs: Array.isArray(parsedData.moodLogs)
      ? parsedData.moodLogs
      : defaults.moodLogs,
    waterEntries: Array.isArray(parsedData.waterEntries)
      ? parsedData.waterEntries
      : defaults.waterEntries,
    waterGoalMl:
      Number.isInteger(parsedData.waterGoalMl) &&
      parsedData.waterGoalMl >= 100 &&
      parsedData.waterGoalMl <= 10000
        ? parsedData.waterGoalMl
        : defaults.waterGoalMl,
    sleepLogs: Array.isArray(parsedData.sleepLogs)
      ? parsedData.sleepLogs
      : defaults.sleepLogs,
    pregnancyJournalEntries: Array.isArray(parsedData.pregnancyJournalEntries)
      ? parsedData.pregnancyJournalEntries
      : defaults.pregnancyJournalEntries,
    appointments: Array.isArray(parsedData.appointments)
      ? parsedData.appointments
      : [],
    ultrasoundRecords: Array.isArray(parsedData.ultrasoundRecords)
      ? parsedData.ultrasoundRecords
      : defaults.ultrasoundRecords,
    pregnancyTests: Array.isArray(parsedData.pregnancyTests)
      ? parsedData.pregnancyTests
      : [],
    testReports: Array.isArray(parsedData.testReports)
      ? parsedData.testReports
      : defaults.testReports,
    medicines: Array.isArray(parsedData.medicines) ? parsedData.medicines : [],
    vaccinationRecords: Array.isArray(parsedData.vaccinationRecords)
      ? parsedData.vaccinationRecords
      : defaults.vaccinationRecords,
    medicalNotes: Array.isArray(parsedData.medicalNotes)
      ? parsedData.medicalNotes
      : defaults.medicalNotes,
    postpartumLogs: Array.isArray(parsedData.postpartumLogs)
      ? parsedData.postpartumLogs
      : [],
    dailyLogs: isRecord(parsedData.dailyLogs) ? parsedData.dailyLogs : {},
    dailyTasks: isRecord(parsedData.dailyTasks) ? parsedData.dailyTasks : {},
    notificationPreferences: normalizeNotificationPreferences(
      parsedData.notificationPreferences,
    ),
  };
};

export const createProfileStore = (profiles = {}) =>
  USER_TYPES.reduce(
    (result, userType) => ({
      ...result,
      [userType]: normalizeProfileData(profiles[userType]),
    }),
    {},
  );

export const migrateStoredHealthData = savedValue => {
  let savedData;
  try {
    savedData = JSON.parse(savedValue);
  } catch {
    throw new Error('Saved health data has an invalid format.');
  }
  if (!isRecord(savedData)) {
    throw new Error('Saved health data has an invalid format.');
  }

  if (isRecord(savedData.profiles)) {
    return {
      activeUserType: normalizeUserType(savedData.activeUserType),
      profiles: createProfileStore(savedData.profiles),
    };
  }

  const activeUserType = normalizeUserType(savedData.userType);
  const legacyProfile = {...savedData};
  delete legacyProfile.userType;

  return {
    activeUserType,
    profiles: createProfileStore({
      [activeUserType]: legacyProfile,
    }),
  };
};

export const updateProfileStore = (
  profiles,
  userType,
  key,
  value,
) => ({
  ...profiles,
  [userType]: {
    ...profiles[userType],
    [key]:
      typeof value === 'function'
        ? value(profiles[userType][key])
        : value,
  },
});
