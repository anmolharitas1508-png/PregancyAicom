import {parseDate, formatUtcDate} from './healthDates';
import {HEIGHT_UNITS, WEIGHT_UNITS, decimalsOfStep} from './measurement';

const isObject = value =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const firstDefined = (...values) => values.find(value => value !== undefined);

const ruleMessage = (step, rule, fallback) => {
  const validation = step?.validation || {};
  const candidate = firstDefined(
    validation.messages?.[rule],
    validation.rules?.[rule]?.message,
    validation.rules?.[rule],
    validation[rule]?.message,
    validation[rule],
  );
  return typeof candidate === 'string' ? candidate : fallback;
};

// The first message the server gives for any of `rules` (newest name
// first, e.g. 'range' before the older 'min'), else `fallback`.
const anyRuleMessage = (step, rules, fallback) => {
  for (const rule of rules) {
    const message = ruleMessage(step, rule, undefined);
    if (message) {
      return message;
    }
  }
  return fallback;
};

// Selection limits: the API sends min_selected / max_selected.
const selectionLimits = validation => ({
  min: firstDefined(
    validation.min_selected,
    validation.min_selections,
    validation.minSelections,
    validation.min,
    1,
  ),
  max: firstDefined(
    validation.max_selected,
    validation.max_selections,
    validation.maxSelections,
    validation.max,
  ),
});

const rangeValue = (range, unit) =>
  isObject(range) ? range[unit] : range;

const getUnitSettings = (step, unit) => {
  const input = step?.input || {};
  const validation = step?.validation || {};
  const inputUnit =
    (Array.isArray(input.units)
      ? input.units.find(item => item?.value === unit)
      : input.units?.[unit]) || {};
  const validationUnit =
    validation.measurement_limits?.[unit] ||
    validation.measurement?.[unit] ||
    validation.per_unit?.[unit] ||
    validation.units?.[unit] ||
    {};
  return {
    min: firstDefined(
      validationUnit.min,
      rangeValue(validation.min, unit),
      rangeValue(validation.minimum, unit),
      rangeValue(input.min, unit),
      inputUnit.min,
    ),
    max: firstDefined(
      validationUnit.max,
      rangeValue(validation.max, unit),
      rangeValue(validation.maximum, unit),
      rangeValue(input.max, unit),
      inputUnit.max,
    ),
    default: firstDefined(
      rangeValue(input.default, unit),
      inputUnit.default,
    ),
    step: firstDefined(validationUnit.step, inputUnit.step),
    decimals: firstDefined(validationUnit.decimals, inputUnit.decimals),
  };
};

// Ruler settings for each unit of a measurement step: the API's range,
// step and decimals, else the app's usual ones for kg / lb / cm / ft.
export const getMeasurementRulerUnits = step =>
  getMeasurementUnits(step).map(unit => {
    const settings = getUnitSettings(step, unit.value);
    const known = [...WEIGHT_UNITS, ...HEIGHT_UNITS].find(
      item => item.value === unit.value,
    ) || {min: 0, max: 300, step: 1, decimals: 0};
    const stepSize =
      Number.isFinite(settings.step) && settings.step > 0
        ? settings.step
        : known.step;
    return {
      value: unit.value,
      label: unit.value,
      min: Number.isFinite(settings.min) ? settings.min : known.min,
      max: Number.isFinite(settings.max) ? settings.max : known.max,
      step: stepSize,
      decimals: Number.isFinite(settings.decimals)
        ? settings.decimals
        : decimalsOfStep(stepSize),
      default: Number.isFinite(settings.default) ? settings.default : undefined,
    };
  });

export const getMeasurementUnits = step => {
  const units = step?.input?.units;
  if (Array.isArray(units)) {
    return units.map(unit =>
      typeof unit === 'string'
        ? {value: unit, label: unit}
        : {value: unit.value, label: unit.label || unit.value},
    ).filter(unit => typeof unit.value === 'string');
  }
  if (isObject(units)) {
    return Object.entries(units).map(([value, unit]) => ({
      value,
      label: typeof unit?.label === 'string' ? unit.label : value,
    }));
  }
  return [];
};

export const getDateBounds = (step, today = new Date()) => {
  const input = step?.input || {};
  const validation = step?.validation || {};
  let minDate = firstDefined(
    validation.earliest_date,
    validation.min_date,
    validation.date_min,
    validation.date_limits?.min,
    validation.date?.min,
    input.min_date,
  );
  let maxDate = firstDefined(
    validation.latest_date,
    validation.max_date,
    validation.date_max,
    validation.date_limits?.max,
    validation.date?.max,
    input.max_date,
  );
  const minAge = firstDefined(validation.min_age, input.min_age);
  const maxAge = firstDefined(validation.max_age, input.max_age);

  const ageBound = age => {
    const date = new Date(
      Date.UTC(today.getFullYear() - age, today.getMonth(), today.getDate()),
    );
    return formatUtcDate(date);
  };

  if (Number.isFinite(minAge)) {
    const ageMaxDate = ageBound(minAge);
    maxDate = maxDate ? (maxDate < ageMaxDate ? maxDate : ageMaxDate) : ageMaxDate;
  }
  if (Number.isFinite(maxAge)) {
    const ageMinDate = ageBound(maxAge);
    minDate = minDate ? (minDate > ageMinDate ? minDate : ageMinDate) : ageMinDate;
  }
  return {
    minDate: typeof minDate === 'string' ? minDate : undefined,
    maxDate: typeof maxDate === 'string' ? maxDate : undefined,
  };
};

export const getInitialOnboardingAnswer = step => {
  if (step?.type === 'multi_select') {
    return [];
  }
  if (step?.type === 'date_choice') {
    return {kind: '', date: ''};
  }
  if (step?.type === 'measurement') {
    const units = getMeasurementUnits(step);
    const unit = units[0]?.value || '';
    const initial = getUnitSettings(step, unit).default;
    return {unit, value: initial === undefined ? '' : String(initial)};
  }
  return '';
};

export const validateOnboardingAnswer = (
  step,
  value,
  today = new Date(),
) => {
  const validation = step?.validation || {};
  const required = firstDefined(validation.required, step?.required, false);
  const skippable = validation.skippable === true;
  const empty =
    value === '' ||
    (Array.isArray(value) && value.length === 0) ||
    (step?.type === 'date_choice' &&
      (!value?.kind || !value?.date)) ||
    (step?.type === 'measurement' &&
      (!value?.unit || value?.value === '' || value?.value === null));

  if (value === null || value === undefined) {
    if (skippable) {
      return '';
    }
    return required
      ? ruleMessage(step, 'required', 'Please answer this question to continue.')
      : '';
  }

  if (empty) {
    if (step?.type === 'multi_select' && Array.isArray(value)) {
      const {min} = selectionLimits(validation);
      if (Number.isFinite(min) && value.length < min) {
        return anyRuleMessage(
          step,
          ['min_selected', 'min_selections', 'required'],
          `Choose at least ${min} option${min === 1 ? '' : 's'}.`,
        );
      }
    }
    if (required || skippable) {
      return ruleMessage(step, 'required', 'Please answer this question to continue.');
    }
    if (step?.type !== 'multi_select' || !Array.isArray(value)) {
      return '';
    }
  }

  if (step.type === 'single_select') {
    const valid = (step.options || []).some(option => option.value === value);
    return valid ? '' : ruleMessage(step, 'options', 'Choose one of the listed options.');
  }

  if (step.type === 'multi_select') {
    if (!Array.isArray(value)) {
      return ruleMessage(step, 'type', 'Choose one or more options.');
    }
    const values = new Set((step.options || []).map(option => option.value));
    if (value.some(item => !values.has(item))) {
      return ruleMessage(step, 'options', 'Choose from the listed options.');
    }
    // exclusive_values (e.g. "none") cannot be picked with anything else.
    const exclusive = (
      Array.isArray(validation.exclusive_values)
        ? validation.exclusive_values
        : ['none']
    ).map(item => String(item).toLowerCase());
    const hasExclusive = value.some(item =>
      exclusive.includes(String(item).toLowerCase()),
    );
    if (hasExclusive && value.length > 1) {
      return anyRuleMessage(
        step,
        ['exclusive', 'none_exclusive'],
        'None cannot be combined with other options.',
      );
    }
    const {min, max} = selectionLimits(validation);
    if (Number.isFinite(min) && value.length < min) {
      return anyRuleMessage(
        step,
        ['min_selected', 'min_selections', 'required'],
        `Choose at least ${min} option${min === 1 ? '' : 's'}.`,
      );
    }
    if (Number.isFinite(max) && value.length > max) {
      return anyRuleMessage(
        step,
        ['max_selected', 'max_selections'],
        `Choose no more than ${max} options.`,
      );
    }
    return '';
  }

  if (step.type === 'date' || step.type === 'date_choice') {
    const dateValue = step.type === 'date_choice' ? value.date : value;
    const parsedDate = parseDate(dateValue);
    if (!parsedDate) {
      return anyRuleMessage(step, ['format', 'date'], 'Choose a valid date.');
    }
    const date = formatUtcDate(parsedDate);
    const {minDate, maxDate} = getDateBounds(step, today);
    if (minDate && date < minDate) {
      return anyRuleMessage(step, ['range', 'min_date'], 'Choose a later date.');
    }
    if (maxDate && date > maxDate) {
      // A date after today gets the "future" message when there is one.
      const todayYmd = formatUtcDate(
        new Date(
          Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()),
        ),
      );
      return anyRuleMessage(
        step,
        date > todayYmd ? ['future', 'range', 'max_date'] : ['range', 'max_date'],
        'Choose an earlier date.',
      );
    }
    if (
      step.type === 'date_choice' &&
      !(step.input?.choices || []).some(choice =>
        (typeof choice === 'string' ? choice : choice?.value) === value.kind,
      )
    ) {
      return ruleMessage(step, 'choices', 'Choose one of the listed date types.');
    }
    return '';
  }

  if (step.type === 'measurement') {
    const units = getMeasurementUnits(step);
    if (!units.some(unit => unit.value === value.unit)) {
      return ruleMessage(step, 'unit', 'Choose a valid unit.');
    }
    const number = Number(value.value);
    if (!Number.isFinite(number)) {
      return ruleMessage(step, 'number', 'Enter a valid number.');
    }
    const {min, max} = getUnitSettings(step, value.unit);
    if (Number.isFinite(min) && number < min) {
      return anyRuleMessage(step, ['range', 'min'], `Enter a value of at least ${min}.`);
    }
    if (Number.isFinite(max) && number > max) {
      return anyRuleMessage(step, ['range', 'max'], `Enter a value no greater than ${max}.`);
    }
  }
  return '';
};

export const onboardingServerErrorMessage = (error, step) => {
  const details = Array.isArray(error?.details) ? error.details : [];
  for (const detail of details) {
    if (typeof detail?.rule === 'string') {
      const message = ruleMessage(
        step,
        detail.rule,
        detail.message || detail.reason || detail.msg,
      );
      if (message) {
        return message;
      }
    }
  }
  return error?.message || 'We could not save your answer. Please try again.';
};

// --- Name step ("What's your name?") ---------------------------------------
// GET /onboarding/steps does not document this type, so accept the likely
// spellings plus any type that mentions "name".
export const NAME_STEP_TYPES = ['text', 'name', 'full_name', 'short_text'];

export const isNameStep = step => {
  const type = String(step?.type || '').toLowerCase();
  return NAME_STEP_TYPES.includes(type) || type.includes('name');
};

// A saved value can be {first_name, last_name} or a plain "First Last" string.
export const nameAnswerOf = value => {
  if (isObject(value)) {
    return {
      first_name: String(value.first_name ?? ''),
      last_name: String(value.last_name ?? ''),
    };
  }
  if (typeof value === 'string' && value.trim()) {
    const clean = value.trim();
    const space = clean.indexOf(' ');
    return space < 0
      ? {first_name: clean, last_name: ''}
      : {
          first_name: clean.slice(0, space),
          last_name: clean.slice(space + 1).trim(),
        };
  }
  return {first_name: '', last_name: ''};
};

const nameMessage = (step, field, rule, fallback) => {
  const messages = step?.validation?.messages || {};
  const fieldMessages = messages[field];
  const candidate = firstDefined(
    isObject(fieldMessages) ? fieldMessages[rule] : undefined,
    messages[`${field}_${rule}`],
    typeof fieldMessages === 'string' ? fieldMessages : undefined,
    field === 'first_name' ? messages[rule] : undefined,
  );
  return typeof candidate === 'string' ? candidate : fallback;
};

const isLastNameRequired = step => {
  const validation = step?.validation || {};
  return Boolean(
    firstDefined(
      validation.last_name_required,
      validation.fields?.last_name?.required,
      validation.last_name?.required,
      Array.isArray(validation.required_fields)
        ? validation.required_fields.includes('last_name')
        : undefined,
      step?.required,
      false,
    ),
  );
};

// Returns {first_name?: message, last_name?: message}; empty means valid.
export const validateNameAnswer = (step, value) => {
  const {first_name, last_name} = nameAnswerOf(value);
  const first = first_name.trim();
  const last = last_name.trim();
  const validation = step?.validation || {};
  const max = firstDefined(validation.max_length, validation.maxLength, 50);
  const errors = {};

  if (!first) {
    errors.first_name = nameMessage(step, 'first_name', 'required', 'Enter your first name');
  } else if (first.length > max) {
    errors.first_name = nameMessage(
      step,
      'first_name',
      'max_length',
      `First name must be ${max} characters or fewer`,
    );
  }

  if (!last && isLastNameRequired(step)) {
    errors.last_name = nameMessage(step, 'last_name', 'required', 'Enter your last name');
  } else if (last.length > max) {
    errors.last_name = nameMessage(
      step,
      'last_name',
      'max_length',
      `Last name must be ${max} characters or fewer`,
    );
  }
  return errors;
};

// The value sent with PUT /onboarding/answers/{step_id}; an empty optional
// last name is left out.
export const nameAnswerPayload = value => {
  const {first_name, last_name} = nameAnswerOf(value);
  const payload = {first_name: first_name.trim()};
  if (last_name.trim()) {
    payload.last_name = last_name.trim();
  }
  return payload;
};
