import {getPregnancyDashboardData} from './usePregnancyData';

describe('pregnancy dashboard data', () => {
  test('uses the saved clinician due date for week, day, and countdown', () => {
    const data = getPregnancyDashboardData(
      {
        pregnancyDatingMethod: 'doctor',
        pregnancyDueDate: '2026-09-17',
      },
      new Date(2026, 2, 12),
    );

    expect(data.progress).toMatchObject({
      week: 14,
      day: 0,
      trimester: 'Second',
    });
    expect(data.daysUntilDue).toBe(189);
    expect(data.progressPercent).toBe(33);
  });

  test('keeps overdue pregnancies available beyond week 40', () => {
    const data = getPregnancyDashboardData(
      {
        pregnancyDatingMethod: 'ultrasound',
        pregnancyDueDate: '2026-03-01',
      },
      new Date(2026, 2, 10),
    );

    expect(data.progress).toMatchObject({
      week: 42,
      day: 2,
      trimester: 'Third',
    });
    expect(data.daysUntilDue).toBe(-9);
    expect(data.progressPercent).toBe(100);
  });

  test('derives the same due date and week from LMP dating', () => {
    const data = getPregnancyDashboardData(
      {
        pregnancyDatingMethod: 'lmp',
        pregnancyLmpDate: '2026-03-01',
      },
      new Date(2026, 2, 29),
    );

    expect(data.dueDate.toISOString().slice(0, 10)).toBe('2026-12-06');
    expect(data.progress).toMatchObject({week: 5, day: 0, trimester: 'First'});
    expect(data.babyDevelopment.week).toBe(5);
  });

  test('returns an empty pregnancy state for missing or invalid dates', () => {
    expect(getPregnancyDashboardData({}, new Date(2026, 2, 12))).toMatchObject({
      progress: null,
      dueDate: null,
      daysUntilDue: null,
    });
    expect(
      getPregnancyDashboardData(
        {
          pregnancyDatingMethod: 'doctor',
          pregnancyDueDate: '2026-02-30',
        },
        new Date(2026, 2, 12),
      ).progress,
    ).toBeNull();
  });
});
