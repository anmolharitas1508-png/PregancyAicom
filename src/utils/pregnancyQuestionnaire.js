import {calculateAge, parseDate} from './healthDates';

export const MINIMUM_PROFILE_AGE = 18;
export const UNDERAGE_PROFILE_ERROR =
  'You must be at least 18 years old to continue with your pregnancy profile.';

export const validateDateOfBirth = (value, today = new Date()) => {
  if (typeof value !== 'string' || !value.trim()) {
    return 'Select your date of birth.';
  }
  const dateOfBirth = parseDate(value.trim());
  if (!dateOfBirth) {
    return 'Select a valid date of birth.';
  }
  const todayUtc = new Date(
    Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()),
  );
  if (dateOfBirth > todayUtc) {
    return 'Date of birth cannot be in the future.';
  }
  const age = calculateAge(dateOfBirth, today);
  if (age === null || age < MINIMUM_PROFILE_AGE) {
    return UNDERAGE_PROFILE_ERROR;
  }
  return '';
};



export const pregnancyQuestionnaireQuestions = [
  {
    id: 'dateOfBirth',
    category: 'Personal information',
    title: 'What is your date of birth?',
    description: 'This helps us keep your profile details accurate.',
    type: 'date',
  },
  {
    id: 'height',
    category: 'Personal information',
    title: 'What is your height?',
    description: 'Choose centimetres or enter feet and inches.',
    type: 'height',
  },
  {
    id: 'weight',
    category: 'Personal information',
    title: 'What is your current weight?',
    description: 'Enter your current weight in kilograms.',
    type: 'weight',
  },
  {
    id: 'trackerExperience',
    category: 'Personal information',
    title: 'Is this your first time using a pregnancy tracker?',
    type: 'single',
    options: ['Yes', 'No'],
  },
  {
    id: 'healthConditions',
    category: 'Personal information',
    title: 'Do you have any existing health conditions?',
    description: 'You can choose not to say. Details are optional.',
    type: 'single',
    options: ['Yes', 'No', 'Prefer not to say'],
  },
  {
    id: 'medications',
    category: 'Personal information',
    title: 'Are you currently taking any medications?',
    description: 'You can choose not to say. Details are optional.',
    type: 'single',
    options: ['Yes', 'No', 'Prefer not to say'],
  },
  {
    id: 'pregnancyWeek',
    category: 'Pregnancy information',
    title: 'How many weeks pregnant are you?',
    description: 'Week and day are optional. You can choose Not sure or Skip.',
    type: 'pregnancyWeek',
    optional: true,
  },
  {
    id: 'dueDate',
    category: 'Pregnancy information',
    title: 'What is your expected due date?',
    description: 'You can skip this if you do not know your due date.',
    type: 'date',
    optional: true,
  },
  {
    id: 'confirmationMethod',
    category: 'Pregnancy information',
    title: 'How did you confirm your pregnancy?',
    type: 'single',
    options: [
      'Home Pregnancy Test',
      'Blood Test',
      'Ultrasound',
      'Doctor Confirmation',
      'Other',
    ],
  },
  {
    id: 'firstUltrasound',
    category: 'Pregnancy information',
    title: 'Have you had your first ultrasound?',
    type: 'single',
    options: ['Yes', 'No'],
  },
  {
    id: 'doctorVisited',
    category: 'Pregnancy information',
    title: 'Have you visited a doctor?',
    type: 'single',
    options: ['Yes', 'No'],
  },
  {
    id: 'firstPregnancy',
    category: 'Pregnancy information',
    title: 'Is this your first pregnancy?',
    type: 'single',
    options: ['Yes', 'No', 'Prefer not to say'],
  },
  {
    id: 'pregnancyType',
    category: 'Pregnancy information',
    title: 'Is this a singleton or multiple pregnancy?',
    type: 'single',
    options: ['One Baby', 'Twins', 'Triplets or More', 'Not Sure'],
  },
  {
    id: 'trimester',
    category: 'Pregnancy information',
    title: 'Which trimester are you in?',
    type: 'single',
    options: ['First Trimester', 'Second Trimester', 'Third Trimester', 'Not Sure'],
  },
  {
    id: 'dietaryPreference',
    category: 'Nutrition & lifestyle',
    title: 'What is your dietary preference?',
    type: 'single',
    options: ['Vegetarian', 'Non-Vegetarian', 'Vegan'],
  },
  {
    id: 'waterIntake',
    category: 'Nutrition & lifestyle',
    title: 'How much water do you drink daily?',
    type: 'single',
    options: ['Less than 1L', '1–2L', '2–3L', 'More than 3L'],
  },
  {
    id: 'exercise',
    category: 'Nutrition & lifestyle',
    title: 'Do you exercise regularly?',
    type: 'single',
    options: ['Yes', 'No', 'Sometimes'],
  },
  {
    id: 'sleepHours',
    category: 'Nutrition & lifestyle',
    title: 'How many hours do you sleep?',
    type: 'single',
    options: [
      'Less than 5 hours',
      '5–7 hours',
      '7–9 hours',
      'More than 9 hours',
    ],
  },
  {
    id: 'prenatalVitamins',
    category: 'Nutrition & lifestyle',
    title: 'Do you take prenatal vitamins?',
    type: 'single',
    options: ['Yes', 'No', 'Not Sure'],
  },
  {
    id: 'foodAllergies',
    category: 'Nutrition & lifestyle',
    title: 'Do you have any food allergies?',
    description: 'You can choose not to say. Details are optional.',
    type: 'single',
    options: ['Yes', 'No', 'Prefer not to say'],
  },
  {
    id: 'symptoms',
    category: 'Pregnancy symptoms',
    title: 'Which symptoms are you experiencing?',
    description: 'Select all that apply, or skip if you prefer.',
    type: 'multiple',
    optional: true,
    options: [
      'Morning Sickness',
      'Nausea',
      'Vomiting',
      'Fatigue',
      'Back Pain',
      'Breast Tenderness',
      'Food Cravings',
      'Food Aversions',
      'Heartburn',
      'Constipation',
      'Frequent Urination',
      'Headaches',
      'Sleep Problems',
      'Swelling',
      'No Symptoms',
    ],
  },
];

export const createInitialPregnancyQuestionnaireAnswers = () => ({
  dateOfBirth: '',
  heightUnit: 'cm',
  heightCm: '',
  heightFeet: '',
  heightInches: '',
  weightKg: '',
  trackerExperience: '',
  healthConditions: '',
  healthConditionDetails: '',
  medications: '',
  medicationDetails: '',
  pregnancyWeek: null,
  pregnancyDays: 0,
  dueDate: '',
  confirmationMethod: '',
  firstUltrasound: '',
  doctorVisited: '',
  firstPregnancy: '',
  pregnancyType: '',
  trimester: '',
  dietaryPreference: '',
  waterIntake: '',
  exercise: '',
  sleepHours: '',
  prenatalVitamins: '',
  foodAllergies: '',
  allergyDetails: '',
  symptoms: [],
  termsAccepted: false,
  healthDataConsent: false,
});

export const getHeightInCm = answers => {
  if (answers.heightUnit === 'cm') {
    if (answers.heightCm === '') {
      return null;
    }
    const heightCm = Number(answers.heightCm);
    return Number.isFinite(heightCm) ? heightCm : null;
  }

  if (!/^\d+$/.test(answers.heightFeet || '')) {
    return null;
  }
  if (
    answers.heightInches !== '' &&
    !/^\d+$/.test(answers.heightInches || '')
  ) {
    return null;
  }

  const feet = Number(answers.heightFeet);
  const inches = answers.heightInches === '' ? 0 : Number(answers.heightInches);
  if (feet < 1 || feet > 8 || inches < 0 || inches > 11) {
    return null;
  }
  return Math.round((feet * 12 + inches) * 2.54 * 10) / 10;
};

export const togglePregnancySymptom = (symptoms, symptom) => {
  if (symptom === 'No Symptoms') {
    return symptoms.includes(symptom) ? [] : [symptom];
  }
  const selectedSymptoms = symptoms.filter(item => item !== 'No Symptoms');
  return selectedSymptoms.includes(symptom)
    ? selectedSymptoms.filter(item => item !== symptom)
    : [...selectedSymptoms, symptom];
};

const isValidDate = value => Boolean(parseDate(value));

export const validatePregnancyQuestion = (questionId, answers) => {
  if (questionId === 'dateOfBirth') {
    return validateDateOfBirth(answers.dateOfBirth);
  }

  if (questionId === 'height') {
    const heightCm = getHeightInCm(answers);
    return heightCm !== null && heightCm >= 50 && heightCm <= 250
      ? ''
      : 'Enter a height between 50 and 250 cm.';
  }

  if (questionId === 'weight') {
    const weightKg = Number(answers.weightKg);
    return answers.weightKg !== '' &&
      Number.isFinite(weightKg) &&
      weightKg >= 1 &&
      weightKg <= 300
      ? ''
      : 'Enter a weight between 1 and 300 kg.';
  }

  if (questionId === 'pregnancyWeek') {
    if (answers.pregnancyWeek === null || answers.pregnancyWeek === 'notSure') {
      return '';
    }
    return (
      Number.isInteger(answers.pregnancyWeek) &&
      answers.pregnancyWeek >= 1 &&
      answers.pregnancyWeek <= 42 &&
      Number.isInteger(answers.pregnancyDays) &&
      answers.pregnancyDays >= 0 &&
      answers.pregnancyDays <= 6
    )
      ? ''
      : 'Choose a pregnancy week from 1 to 42 and days from 0 to 6.';
  }

  if (questionId === 'dueDate') {
    return answers.dueDate === '' || isValidDate(answers.dueDate)
      ? ''
      : 'Select a valid due date.';
  }

  if (questionId === 'symptoms') {
    return Array.isArray(answers.symptoms) ? '' : 'Select your symptoms.';
  }

  if (questionId === 'termsAccepted') {
    return answers.termsAccepted
      ? ''
      : 'Please accept the Terms of Use and Privacy Policy to continue.';
  }

  const answer = answers[questionId];
  return typeof answer === 'string' && answer.trim()
    ? ''
    : 'Please choose an option to continue.';
};
