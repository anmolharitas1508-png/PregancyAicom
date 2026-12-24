import {
  onboardingAnswerLabel,
  profileOnboardingDetails,
  profilePregnancyDetails,
} from './profilePresentation';

describe('profile presentation', () => {
  test('uses onboarding option labels and the server question title', () => {
    const steps = [
      {
        id: 'mindful_of',
        title: 'Mindful of',
        type: 'multi_select',
        answered: true,
        value: ['none', 'smoking'],
        options: [
          { value: 'none', label: 'None' },
          { value: 'smoking', label: 'Smoking' },
        ],
      },
      {
        id: 'skipped',
        title: 'Skipped answer',
        answered: true,
        skipped: true,
        value: 'yes',
      },
      { id: 'unanswered', title: 'Unanswered', value: 'yes' },
    ];

    expect(profileOnboardingDetails(steps)).toEqual([
      { label: 'Mindful of', value: 'None, Smoking' },
    ]);
  });

  test('formats date-choice answers using the server option label', () => {
    const step = {
      title: 'Pregnancy date',
      type: 'date_choice',
      options: [{ value: 'due_date', label: 'Due date' }],
    };
    const expectedDate = new Intl.DateTimeFormat(undefined, {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
      year: 'numeric',
    }).format(new Date('2027-06-08T00:00:00.000Z'));

    expect(
      onboardingAnswerLabel(step, {
        kind: 'due_date',
        date: '2027-06-08',
      }),
    ).toBe(`Due date: ${expectedDate}`);
  });

  test('uses profile answers with labels from the onboarding steps', () => {
    expect(
      profileOnboardingDetails(
        [
          {
            id: 'activity_level',
            title: 'Activity level',
            answered: true,
            value: 'old_value',
            options: [{ value: 'very_active', label: 'Very active' }],
          },
        ],
        { activity_level: 'very_active' },
      ),
    ).toEqual([{ label: 'Activity level', value: 'Very active' }]);
  });

  test('renders pregnancy calculations from the profile response', () => {
    expect(
      profilePregnancyDetails({
        pregnancy_week: 15,
        trimester: 2,
        due_date: '2027-06-08',
        days_to_go: 172,
      }),
    ).toEqual([
      { label: 'Pregnancy Week', value: 'Week 15' },
      { label: 'Trimester', value: 'Trimester 2' },
      {
        label: 'Due Date',
        value: new Intl.DateTimeFormat(undefined, {
          day: 'numeric',
          month: 'short',
          timeZone: 'UTC',
          year: 'numeric',
        }).format(new Date('2027-06-08T00:00:00.000Z')),
      },
      { label: 'Days to Go', value: '172 days' },
    ]);
  });
});
