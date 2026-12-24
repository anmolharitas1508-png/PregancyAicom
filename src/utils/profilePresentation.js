const optionValue = option =>
  typeof option === 'string' ? option : option?.value;

const optionLabel = option =>
  typeof option === 'string' ? option : option?.label || option?.value;

const optionsOf = step => [
  ...(Array.isArray(step?.options) ? step.options : []),
  ...(Array.isArray(step?.groups)
    ? step.groups.flatMap(group => group?.options || [])
    : []),
];

const labelFor = (step, value) => {
  const option = optionsOf(step).find(item => optionValue(item) === value);
  return option ? optionLabel(option) : String(value);
};

const dateLabel = value => {
  if (typeof value !== 'string') {
    return '';
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    return value;
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    return value;
  }
  return new Intl.DateTimeFormat(undefined, {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
    year: 'numeric',
  }).format(date);
};

export const onboardingAnswerLabel = (step, value) => {
  if (value == null || value === '') {
    return '';
  }
  if (Array.isArray(value)) {
    return value.map(item => labelFor(step, item)).join(', ');
  }
  if (typeof value === 'object') {
    if (typeof value.date === 'string') {
      const kind = value.kind ? labelFor(step, value.kind) : '';
      return [kind, dateLabel(value.date)].filter(Boolean).join(': ');
    }
    if (value.value != null) {
      return [value.value, value.unit].filter(Boolean).join(' ');
    }
    return Object.values(value)
      .filter(item => typeof item === 'string' || typeof item === 'number')
      .map(item => labelFor(step, item))
      .join(', ');
  }
  if (step?.type === 'date') {
    return dateLabel(String(value));
  }
  return labelFor(step, value);
};

const profileAnswerForStep = (profile, step) => {
  const id = String(step?.id || '').toLowerCase();
  if (!profile || !id) {
    return undefined;
  }
  if (
    step.type === 'date_choice' ||
    /pregnancy_date|due_date|menstrual_period|\blmp\b/.test(id)
  ) {
    return profile.pregnancy_date
      ? {
          kind: profile.pregnancy_date_kind,
          date: profile.pregnancy_date,
        }
      : undefined;
  }
  if (/date_of_birth|\bdob\b|birth/.test(id)) {
    return profile.date_of_birth;
  }
  if (/first_pregnancy/.test(id)) {
    return profile.first_pregnancy;
  }
  if (/pre.?pregnancy.?weight|weight/.test(id)) {
    return profile.pre_pregnancy_weight_kg == null
      ? undefined
      : { value: profile.pre_pregnancy_weight_kg, unit: 'kg' };
  }
  if (/height/.test(id)) {
    return profile.height_cm == null
      ? undefined
      : { value: profile.height_cm, unit: 'cm' };
  }
  if (/activity/.test(id)) {
    return profile.activity_level;
  }
  if (/mindful/.test(id)) {
    return profile.mindful_of;
  }
  return undefined;
};

export const profileOnboardingDetails = (steps, profile) =>
  (Array.isArray(steps) ? steps : [])
    .filter(step => step?.answered && !step?.skipped)
    .map(step => ({
      label: step.title || step.id,
      value: onboardingAnswerLabel(
        step,
        profileAnswerForStep(profile, step) ?? step.value,
      ),
    }))
    .filter(detail => detail.label && detail.value);

export const profilePregnancyDetails = profile => {
  if (!profile) {
    return [];
  }
  return [
    {
      label: 'Pregnancy Week',
      value:
        profile.pregnancy_week == null ? '' : `Week ${profile.pregnancy_week}`,
    },
    {
      label: 'Trimester',
      value: profile.trimester == null ? '' : `Trimester ${profile.trimester}`,
    },
    { label: 'Due Date', value: dateLabel(profile.due_date) },
    {
      label: 'Days to Go',
      value: profile.days_to_go == null ? '' : `${profile.days_to_go} days`,
    },
  ].filter(detail => detail.value);
};
