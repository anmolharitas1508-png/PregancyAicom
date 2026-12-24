import {
  getDateBounds,
  getInitialOnboardingAnswer,
  getMeasurementUnits,
  isNameStep,
  nameAnswerOf,
  nameAnswerPayload,
  onboardingServerErrorMessage,
  validateNameAnswer,
  validateOnboardingAnswer,
} from './onboardingValidation';

describe('server-driven onboarding validation', () => {
  test('enforces exclusive none selection and server-provided selection limits', () => {
    const step = {
      type: 'multi_select',
      required: true,
      options: [
        {value: 'none'},
        {value: 'allergy'},
        {value: 'diabetes'},
        {value: 'asthma'},
      ],
      validation: {
        min_selections: 1,
        max_selections: 2,
        messages: {none_exclusive: 'Choose none by itself.'},
      },
    };

    expect(validateOnboardingAnswer(step, [])).toContain('at least 1');
    expect(validateOnboardingAnswer(step, ['none', 'allergy'])).toBe(
      'Choose none by itself.',
    );
    expect(validateOnboardingAnswer(step, ['allergy', 'diabetes'])).toBe('');
    expect(
      validateOnboardingAnswer(step, ['allergy', 'diabetes', 'asthma']),
    ).toContain('no more than 2');
  });

  test('converts age constraints to date-picker boundaries and validates the date', () => {
    const step = {
      type: 'date',
      required: true,
      input: {min_age: 18, max_age: 65},
    };
    const today = new Date(2026, 11, 1);

    expect(getDateBounds(step, today)).toEqual({
      minDate: '1961-12-01',
      maxDate: '2008-12-01',
    });
    expect(validateOnboardingAnswer(step, '2009-01-01', today)).toContain(
      'earlier',
    );
    expect(validateOnboardingAnswer(step, '1980-04-12', today)).toBe('');
  });

  test('uses the unit-specific measurement rules and initial unit default', () => {
    const step = {
      type: 'measurement',
      input: {
        units: ['kg', 'lb'],
        min: {kg: 1, lb: 2},
        max: {kg: 300, lb: 660},
        default: {kg: 65, lb: 143},
      },
      validation: {required: true},
    };

    expect(getMeasurementUnits(step)).toEqual([
      {value: 'kg', label: 'kg'},
      {value: 'lb', label: 'lb'},
    ]);
    expect(getInitialOnboardingAnswer(step)).toEqual({
      unit: 'kg',
      value: '65',
    });
    expect(validateOnboardingAnswer(step, {unit: 'kg', value: '301'})).toContain(
      'no greater',
    );
    expect(validateOnboardingAnswer(step, {unit: 'lb', value: '143'})).toBe('');
  });

  test('uses the matching server rule message on a rejected answer', () => {
    const step = {
      type: 'single_select',
      validation: {messages: {required: 'Please choose an answer.'}},
    };

    expect(
      onboardingServerErrorMessage(
        {
          details: [{rule: 'required', message: 'Fallback message'}],
        },
        step,
      ),
    ).toBe('Please choose an answer.');
  });

  test('only accepts null as a skip when the step is skippable', () => {
    const step = {
      type: 'single_select',
      required: true,
      options: [{value: 'yes'}],
      validation: {required: true, skippable: true},
    };

    expect(validateOnboardingAnswer(step, null)).toBe('');
    expect(validateOnboardingAnswer(step, '')).toContain('answer');
  });
});

describe('name step', () => {
  const nameStep = {id: 'name', type: 'text', required: false, validation: {}};

  test('recognises the likely type strings', () => {
    ['text', 'name', 'full_name', 'short_text', 'name_input'].forEach(type =>
      expect(isNameStep({type})).toBe(true),
    );
    expect(isNameStep({type: 'single_select'})).toBe(false);
  });

  test('prefills from an object or a plain string', () => {
    expect(nameAnswerOf({first_name: 'Asha', last_name: 'Rao'})).toEqual({
      first_name: 'Asha',
      last_name: 'Rao',
    });
    expect(nameAnswerOf('Asha Mary Rao')).toEqual({
      first_name: 'Asha',
      last_name: 'Mary Rao',
    });
    expect(nameAnswerOf('Asha')).toEqual({first_name: 'Asha', last_name: ''});
    expect(nameAnswerOf(null)).toEqual({first_name: '', last_name: ''});
  });

  test('first name is required and limited to 50 characters', () => {
    expect(validateNameAnswer(nameStep, {first_name: '  '})).toEqual({
      first_name: 'Enter your first name',
    });
    expect(
      validateNameAnswer(nameStep, {first_name: 'a'.repeat(51)}).first_name,
    ).toMatch(/50 characters/);
    expect(validateNameAnswer(nameStep, {first_name: 'Asha'})).toEqual({});
  });

  test('last name is required only when the step says so', () => {
    expect(
      validateNameAnswer({...nameStep, required: true}, {first_name: 'Asha'}),
    ).toEqual({last_name: 'Enter your last name'});
    expect(
      validateNameAnswer(
        {...nameStep, validation: {required_fields: ['first_name', 'last_name']}},
        {first_name: 'Asha'},
      ).last_name,
    ).toBeTruthy();
    expect(
      validateNameAnswer(nameStep, {first_name: 'Asha', last_name: 'b'.repeat(51)})
        .last_name,
    ).toMatch(/50 characters/);
  });

  test('uses server messages when given', () => {
    const step = {
      ...nameStep,
      validation: {messages: {first_name: {required: 'Tell us your name'}}},
    };
    expect(validateNameAnswer(step, {}).first_name).toBe('Tell us your name');
  });

  test('sends trimmed names and leaves out an empty last name', () => {
    expect(nameAnswerPayload({first_name: ' Asha ', last_name: ' Rao '})).toEqual({
      first_name: 'Asha',
      last_name: 'Rao',
    });
    expect(nameAnswerPayload({first_name: 'Asha', last_name: ' '})).toEqual({
      first_name: 'Asha',
    });
  });
});

// Steps exactly as GET /onboarding/steps returns them (trimmed options).
describe('GET /onboarding/steps validation field names', () => {
  const today = new Date(2026, 11, 7);

  const dob = {
    id: 'date_of_birth',
    type: 'date',
    required: true,
    input: {min_age: 13, max_age: 60},
    validation: {
      required: true,
      skippable: false,
      format: 'YYYY-MM-DD',
      earliest_date: '1966-12-07',
      latest_date: '2013-12-07',
      messages: {
        required: 'Please enter your date of birth.',
        format: 'Please enter a valid date.',
        future: "Date of birth can't be in the future.",
        range: 'You must be between 13 and 60 years old.',
      },
    },
  };

  const pregnancyDate = {
    id: 'pregnancy_date',
    type: 'date_choice',
    required: true,
    input: {
      choices: [
        {value: 'due_date', label: 'Due Date'},
        {value: 'last_period', label: 'First day of last period'},
      ],
    },
    validation: {
      required: true,
      skippable: false,
      earliest_date: '2026-01-21',
      latest_date: '2027-10-23',
      messages: {
        required: 'Please choose a date.',
        range: 'This date is too far from today. Please check it.',
      },
    }, 
  };

  const weight = {
    id: 'pre_pregnancy_weight',
    type: 'measurement',
    required: false,
    input: {
      units: [
        {value: 'kg', label: 'Kilogram'},
        {value: 'lb', label: 'Pound'},
      ],
      min: {kg: 30, lb: 66},
      max: {kg: 300, lb: 660},
      default: {kg: 70},
    },
    validation: {
      required: false,
      skippable: true,
      skip_label: 'Skip for now',
      per_unit: {
        kg: {min: 30, max: 300, step: 0.1, decimals: 1},
        lb: {min: 66, max: 660, step: 0.1, decimals: 1},
      },
      messages: {
        required: 'Please enter a value.',
        range: 'Please enter a value within the allowed range.',
      },
    },
  };

  const mindful = {
    id: 'mindful_of',
    type: 'multi_select',
    required: false,
    options: [
      {value: 'smoking', label: 'Smoking'},
      {value: 'asthma', label: 'Asthma'},
      {value: 'none', label: 'None / prefer not to say'},
    ],
    validation: {
      required: false,
      skippable: true,
      skip_label: 'Skip for now',
      min_selected: 0,
      max_selected: 2,
      exclusive_values: ['none'],
      messages: {
        exclusive: "'None of these' can't be picked together with other options.",
      },
    },
  };

  test('earliest_date / latest_date limit the date and use the range message', () => {
    expect(getDateBounds(dob, today)).toEqual({
      minDate: '1966-12-07',
      maxDate: '2013-12-07',
    });
    expect(validateOnboardingAnswer(dob, '1950-01-01', today)).toBe(
      'You must be between 13 and 60 years old.',
    );
    expect(validateOnboardingAnswer(dob, '2020-01-01', today)).toBe(
      'You must be between 13 and 60 years old.',
    );
    expect(validateOnboardingAnswer(dob, '2027-01-01', today)).toBe(
      "Date of birth can't be in the future.",
    );
    expect(validateOnboardingAnswer(dob, '2006-08-15', today)).toBe('');

    expect(
      validateOnboardingAnswer(
        pregnancyDate,
        {kind: 'due_date', date: '2028-01-01'},
        today,
      ),
    ).toBe('This date is too far from today. Please check it.');
    expect(
      validateOnboardingAnswer(
        pregnancyDate,
        {kind: 'due_date', date: '2027-06-07'},
        today,
      ),
    ).toBe('');
  });

  test('measurement limits per unit use the range message', () => {
    expect(validateOnboardingAnswer(weight, {unit: 'lb', value: '60'})).toBe(
      'Please enter a value within the allowed range.',
    );
    expect(validateOnboardingAnswer(weight, {unit: 'kg', value: '301'})).toBe(
      'Please enter a value within the allowed range.',
    );
    expect(validateOnboardingAnswer(weight, {unit: 'lb', value: '154.3'})).toBe('');
  });

  test('exclusive_values and min_selected / max_selected are respected', () => {
    expect(validateOnboardingAnswer(mindful, ['none', 'smoking'])).toBe(
      "'None of these' can't be picked together with other options.",
    );
    expect(validateOnboardingAnswer(mindful, ['none'])).toBe('');
    expect(validateOnboardingAnswer(mindful, ['smoking', 'asthma'])).toBe('');
    expect(
      validateOnboardingAnswer(
        {...mindful, options: [...mindful.options, {value: 'x', label: 'X'}]},
        ['smoking', 'asthma', 'x'],
      ),
    ).toBe('Choose no more than 2 options.');
    // Skipping sends null, which a skippable step accepts.
    expect(validateOnboardingAnswer(mindful, null)).toBe('');
  });

  test("a server 422 uses the step's message for its rule, else the reason", () => {
    expect(
      onboardingServerErrorMessage(
        {details: [{field: 'value', reason: 'out of range', rule: 'range'}]},
        weight,
      ),
    ).toBe('Please enter a value within the allowed range.');
    expect(
      onboardingServerErrorMessage(
        {details: [{field: 'value', reason: 'is not applicable', rule: 'not_applicable'}]},
        weight,
      ),
    ).toBe('is not applicable');
  });
});
