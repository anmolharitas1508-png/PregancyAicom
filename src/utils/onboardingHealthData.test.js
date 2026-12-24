import {
  healthFieldsFromOnboardingAnswer,
  healthFieldsFromOnboardingSteps,
  profilePregnancyAnswerFor,
} from './onboardingHealthData';

describe('healthFieldsFromOnboardingAnswer', () => {
  it('maps a due date choice', () => {
    expect(
      healthFieldsFromOnboardingAnswer(
        {id: 'due_date', type: 'date_choice'},
        {kind: 'due_date', date: '2027-05-10'},
      ),
    ).toEqual({
      pregnancyDueDate: '2027-05-10',
      pregnancyDatingMethod: 'doctor',
      pregnancyLmpDate: '',
    });
  });

  it('maps a last period choice and fills the due date', () => {
    expect(
      healthFieldsFromOnboardingAnswer(
        {id: 'due_date', type: 'date_choice'},
        {kind: 'last_period', date: '2026-10-01'},
      ),
    ).toEqual({
      pregnancyLmpDate: '2026-10-01',
      pregnancyDatingMethod: 'lmp',
      pregnancyDueDate: '2027-07-08',
    });
  });

  it('maps date of birth, height and weight', () => {
    expect(
      healthFieldsFromOnboardingAnswer(
        {id: 'date_of_birth', type: 'date'},
        '1995-02-03',
      ),
    ).toEqual({dateOfBirth: '1995-02-03'});
    expect(
      healthFieldsFromOnboardingAnswer(
        {id: 'height', type: 'measurement'},
        {unit: 'in', value: 64},
      ),
    ).toEqual({heightCm: 162.6});
    expect(
      healthFieldsFromOnboardingAnswer(
        {id: 'weight', type: 'measurement'},
        {unit: 'kg', value: 60},
      ),
    ).toEqual({weightKg: 60, prePregnancyWeightKg: 60});
  });

  it('maps the name step', () => {
    expect(
      healthFieldsFromOnboardingAnswer(
        {id: 'name', type: 'text'},
        {first_name: 'Asha', last_name: 'Rao'},
      ),
    ).toEqual({displayName: 'Asha Rao'});
  });

  it('ignores skipped and unknown answers', () => {
    expect(
      healthFieldsFromOnboardingAnswer({id: 'role', type: 'single_select'}, 'x'),
    ).toEqual({});
    expect(
      healthFieldsFromOnboardingAnswer({id: 'height', type: 'measurement'}, null),
    ).toEqual({});
  });
});

describe('healthFieldsFromOnboardingSteps', () => {
  it('merges every answered step', () => {
    expect(
      healthFieldsFromOnboardingSteps([
        {id: 'role', type: 'single_select', value: 'pregnant'},
        {id: 'due_date', type: 'date_choice', value: {kind: 'due', date: '2027-05-10'}},
        {id: 'height', type: 'measurement', value: null},
      ]),
    ).toEqual({
      pregnancyDueDate: '2027-05-10',
      pregnancyDatingMethod: 'doctor',
      pregnancyLmpDate: '',
    });
  });

  describe('profilePregnancyAnswerFor', () => {
    const steps = [
      {
        id: 'pregnancy_date',
        title: 'When is your pregnancy date?',
        type: 'date_choice',
        input: {
          choices: [
            {value: 'due_date', label: 'Due date'},
            {value: 'last_period', label: 'First day of last period'},
          ],
        },
      },
    ];

    it('creates a backend due-date answer using the server option value', () => {
      expect(
        profilePregnancyAnswerFor(steps, {
          pregnancyDueDate: '2027-06-08',
          pregnancyLmpDate: '',
          pregnancyDatingMethod: 'doctor',
        }),
      ).toEqual({
        stepId: 'pregnancy_date',
        value: {kind: 'due_date', date: '2027-06-08'},
      });
    });

    it('creates a backend last-period answer when pregnancy dating uses LMP', () => {
      expect(
        profilePregnancyAnswerFor(steps, {
          pregnancyDueDate: '2027-07-08',
          pregnancyLmpDate: '2026-10-01',
          pregnancyDatingMethod: 'lmp',
        }),
      ).toEqual({
        stepId: 'pregnancy_date',
        value: {kind: 'last_period', date: '2026-10-01'},
      });
    });

    it('does not guess when no pregnancy date step is available', () => {
      expect(
        profilePregnancyAnswerFor(
          [{id: 'date_of_birth', title: 'Date of birth', type: 'date'}],
          {
            pregnancyDueDate: '2027-06-08',
            pregnancyLmpDate: '',
            pregnancyDatingMethod: 'doctor',
          },
        ),
      ).toBeNull();
    });
  });
});
