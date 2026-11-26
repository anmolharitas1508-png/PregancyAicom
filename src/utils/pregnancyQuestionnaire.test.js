import {
  createInitialPregnancyQuestionnaireAnswers,
  getHeightInCm,
  togglePregnancySymptom,
  validatePregnancyQuestion,
} from './pregnancyQuestionnaire';

describe('pregnancy questionnaire answers', () => {
  test('converts feet and inches to centimetres for profile validation', () => {
    const answers = {
      ...createInitialPregnancyQuestionnaireAnswers(),
      heightUnit: 'ft',
      heightFeet: '5',
      heightInches: '4',
    };

    expect(getHeightInCm(answers)).toBe(162.6);
    expect(validatePregnancyQuestion('height', answers)).toBe('');
  });

  test('does not treat an untouched height field as zero centimetres', () => {
    const answers = createInitialPregnancyQuestionnaireAnswers();

    expect(getHeightInCm(answers)).toBeNull();
    expect(validatePregnancyQuestion('height', answers)).toBe(
      'Enter a height between 50 and 250 cm.',
    );
  });

  test('selecting No Symptoms clears other symptoms and vice versa', () => {
    expect(togglePregnancySymptom(['Nausea', 'Fatigue'], 'No Symptoms')).toEqual([
      'No Symptoms',
    ]);
    expect(togglePregnancySymptom(['No Symptoms'], 'Back Pain')).toEqual([
      'Back Pain',
    ]);
  });

  test('allows both pregnancy week and due date to remain unknown', () => {
    const answers = createInitialPregnancyQuestionnaireAnswers();

    expect(validatePregnancyQuestion('pregnancyWeek', answers)).toBe('');
    expect(validatePregnancyQuestion('dueDate', answers)).toBe('');
  });
});

describe('date of birth 18+ validation', () => {
  const {
    validateDateOfBirth,
    UNDERAGE_PROFILE_ERROR,
  } = require('./pregnancyQuestionnaire');
  const {calculateAge} = require('./healthDates');
  const today = new Date(2026, 10, 23); // 23 Nov 2026, local time

  it('calculates age from full day, month and year', () => {
    expect(calculateAge('23/11/2008', today)).toBe(18);
    expect(calculateAge('24/11/2008', today)).toBe(17);
    expect(calculateAge('22/12/2008', today)).toBe(17);
    expect(calculateAge('31/12/2007', today)).toBe(18);
    expect(calculateAge('24/11/2026', today)).toBeNull();
    expect(calculateAge('', today)).toBeNull();
  });

  it('allows users who are exactly 18 or older', () => {
    expect(validateDateOfBirth('23/11/2008', today)).toBe('');
    expect(validateDateOfBirth('2000-01-15', today)).toBe('');
  });

  it('blocks users younger than 18, even in their 18th birth year', () => {
    expect(validateDateOfBirth('24/11/2008', today)).toBe(UNDERAGE_PROFILE_ERROR);
    expect(validateDateOfBirth('01/01/2015', today)).toBe(UNDERAGE_PROFILE_ERROR);
  });

  it('rejects empty, invalid and future dates', () => {
    expect(validateDateOfBirth('', today)).toBe('Select your date of birth.');
    expect(validateDateOfBirth(undefined, today)).toBe('Select your date of birth.');
    expect(validateDateOfBirth('31/02/2000', today)).toBe('Select a valid date of birth.');
    expect(validateDateOfBirth('abc', today)).toBe('Select a valid date of birth.');
    expect(validateDateOfBirth('24/11/2026', today)).toBe(
      'Date of birth cannot be in the future.',
    );
  });
});
