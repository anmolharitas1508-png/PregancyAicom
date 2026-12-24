import {addDays, formatUtcDate, parseDate, toStorageDate} from './healthDates';
import {isNameStep} from './onboardingValidation';

// The onboarding answers are saved on the backend (PUT /onboarding/answers),
// but Home and Profile read the health data kept on the phone. This turns one
// answered onboarding step into the health data fields it fills, so the
// details entered during onboarding show up there right away.
//
// Step ids come from the server, so they are matched loosely by name.

const PREGNANCY_DAYS = 280;
const CONCEPTION_TO_DUE_DAYS = 266;

const idOf = step => String(step?.id || '').toLowerCase();

const isDueText = text => /due|edd/.test(text);
const isLmpText = text => /lmp|period|menstru/.test(text);
const isConceptionText = text => /concep/.test(text);
const isDobText = text =>
  /dob|birth/.test(text) && !/baby|child|deliver|postpartum/.test(text);

const toNumber = value => {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

const round1 = number => Math.round(number * 10) / 10;

const toCm = ({unit, value}) => {
  const number = toNumber(value);
  if (number == null) {
    return null;
  }
  const u = String(unit || '').toLowerCase();
  if (u === 'm') {
    return round1(number * 100);
  }
  if (u === 'in' || u === 'inch' || u === 'inches') {
    return round1(number * 2.54);
  }
  if (u === 'ft' || u === 'feet') {
    return round1(number * 30.48);
  }
  return round1(number);
};

const toKg = ({unit, value}) => {
  const number = toNumber(value);
  if (number == null) {
    return null;
  }
  const u = String(unit || '').toLowerCase();
  if (u === 'lb' || u === 'lbs' || u === 'pound' || u === 'pounds') {
    return round1(number * 0.45359237);
  }
  if (u === 'g') {
    return round1(number / 1000);
  }
  return round1(number);
};

const pregnancyFieldsFor = (kindText, dateValue) => {
  const date = toStorageDate(dateValue);
  if (!date) {
    return {};
  }
  if (isDueText(kindText)) {
    return {
      pregnancyDueDate: date,
      pregnancyDatingMethod: 'doctor',
      pregnancyLmpDate: '',
    };
  }
  if (isLmpText(kindText)) {
    return {
      pregnancyLmpDate: date,
      pregnancyDatingMethod: 'lmp',
      // Screens that read only the due date (Home) need it too.
      pregnancyDueDate: formatUtcDate(addDays(parseDate(date), PREGNANCY_DAYS)),
    };
  }
  if (isConceptionText(kindText)) {
    return {
      pregnancyDueDate: formatUtcDate(
        addDays(parseDate(date), CONCEPTION_TO_DUE_DAYS),
      ),
      pregnancyDatingMethod: 'doctor',
      pregnancyLmpDate: '',
    };
  }
  return {};
};

export const healthFieldsFromOnboardingAnswer = (step, value) => {
  if (!step || value == null || value === '') {
    return {};
  }
  const id = idOf(step);

  if (isNameStep(step)) {
    const displayName =
      typeof value === 'string'
        ? value.trim()
        : [value?.first_name, value?.last_name]
            .map(part => (typeof part === 'string' ? part.trim() : ''))
            .filter(Boolean)
            .join(' ');
    return displayName ? {displayName} : {};
  }

  if (step.type === 'date_choice') {
    // The chosen kind decides (the step id is often "due_date" whatever is
    // picked); the id is only a fallback for an unrecognised kind.
    const fromKind = pregnancyFieldsFor(
      String(value?.kind || '').toLowerCase(),
      value?.date,
    );
    return Object.keys(fromKind).length
      ? fromKind
      : pregnancyFieldsFor(id, value?.date);
  }

  if (step.type === 'date') {
    if (isDobText(id)) {
      const date = toStorageDate(value);
      return date ? {dateOfBirth: date} : {};
    }
    return pregnancyFieldsFor(id, value);
  }

  if (step.type === 'measurement' && value && typeof value === 'object') {
    if (id.includes('height')) {
      const heightCm = toCm(value);
      return heightCm != null && heightCm >= 50 && heightCm <= 250
        ? {heightCm}
        : {};
    }
    if (id.includes('weight')) {
      const kg = toKg(value);
      if (kg == null || kg < 1 || kg > 300) {
        return {};
      }
      // Profile shows the pre-pregnancy weight; onboarding asks it once.
      return /pre|before/.test(id)
        ? {prePregnancyWeightKg: kg}
        : {weightKg: kg, prePregnancyWeightKg: kg};
    }
  }

  return {};
};

// All answered steps (as the server returns them, with `value`) at once.
export const healthFieldsFromOnboardingSteps = steps =>
  (steps || []).reduce(
    (fields, step) =>
      step?.value == null
        ? fields
        : {...fields, ...healthFieldsFromOnboardingAnswer(step, step.value)},
    {},
  );

const isPregnancyDateStep = step => {
  const identity = `${step?.id || ''} ${step?.title || ''}`.toLowerCase();
  return (
    ['date', 'date_choice'].includes(step?.type) &&
    /pregnan|due|edd|lmp|period|menstrual|conception/.test(identity)
  );
};

const optionValue = option =>
  typeof option === 'string' ? option : option?.value;

const optionLabel = option =>
  typeof option === 'string' ? option : option?.label || option?.value;

export const profilePregnancyAnswerFor = (
  steps,
  {pregnancyDueDate, pregnancyLmpDate, pregnancyDatingMethod},
) => {
  const dateChoiceCandidates = (steps || []).filter(
    step => step?.type === 'date_choice',
  );
  const dateCandidates = (steps || []).filter(
    step => step?.type === 'date' && isPregnancyDateStep(step),
  );
  const step =
    dateChoiceCandidates.find(isPregnancyDateStep) ||
    (dateChoiceCandidates.length === 1 ? dateChoiceCandidates[0] : null) ||
    dateCandidates[0];
  if (!step?.id) {
    return null;
  }

  const useLmp =
    pregnancyDatingMethod === 'lmp' && Boolean(toStorageDate(pregnancyLmpDate));
  const date = toStorageDate(
    useLmp ? pregnancyLmpDate : pregnancyDueDate,
  );
  if (!date) {
    return null;
  }
  if (step.type !== 'date_choice') {
    return {stepId: step.id, value: date};
  }

  const choices = Array.isArray(step.input?.choices)
    ? step.input.choices
    : Array.isArray(step.options)
    ? step.options
    : [];
  const kindPattern = useLmp ? /lmp|period|menstrual/ : /due|edd/;
  const selected = choices.find(option =>
    kindPattern.test(
      `${optionValue(option) || ''} ${optionLabel(option) || ''}`.toLowerCase(),
    ),
  );
  if (choices.length && !selected) {
    return null;
  }

  return {
    stepId: step.id,
    value: {
      kind: optionValue(selected) || (useLmp ? 'last_period' : 'due_date'),
      date,
    },
  };
};
