import {calculatePregnancyProgress, getPregnancyDueDate} from './pregnancyCalculator';

describe('pregnancy calculator', () => {
  const today = new Date(2026, 2, 29);

  test('calculates gestational week and due date from LMP', () => {
    const pregnancy = {
      pregnancyDatingMethod: 'lmp',
      pregnancyLmpDate: '2026-03-01',
    };

    expect(getPregnancyDueDate(pregnancy).toISOString().slice(0, 10)).toBe(
      '2026-12-06',
    );
    expect(calculatePregnancyProgress(pregnancy, today)).toMatchObject({
      week: 5,
      day: 0,
      trimester: 'First',
      datingMethod: 'lmp',
    });
  });

  test.each(['doctor', 'ultrasound'])(
    'uses a clinician-confirmed due date for %s dating',
    method => {
      const progress = calculatePregnancyProgress( 
        {
          pregnancyDatingMethod: method,
          pregnancyDueDate: '2026-09-17',
        },
        new Date(2026, 2, 12),
      );

      expect(progress).toMatchObject({
        week: 14,
        day: 0,
        trimester: 'Second',
        datingMethod: method,
      });
    },
  );

  test('handles missing or invalid dates without returning a false pregnancy week', () => {
    expect(calculatePregnancyProgress({}, today)).toBeNull();
    expect(
      calculatePregnancyProgress(
        {
          pregnancyDatingMethod: 'lmp',
          pregnancyLmpDate: '2026-02-30',
        },
        today,
      ),
    ).toBeNull();
    expect(
      calculatePregnancyProgress(
        {
          pregnancyDatingMethod: 'doctor',
          pregnancyDueDate: '2027-12-06',
        },
        today,
      ),
    ).toBeNull();
  });
});
