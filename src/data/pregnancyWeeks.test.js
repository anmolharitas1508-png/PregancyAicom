import { PREGNANCY_WEEKS, getPregnancyWeek } from './pregnancyWeeks';

describe('pregnancy week content', () => {
  test('contains all 40 weeks in order with a trimester', () => {
    expect(PREGNANCY_WEEKS).toHaveLength(40);
    expect(PREGNANCY_WEEKS.map(entry => entry.week)).toEqual(
      Array.from({ length: 40 }, (_, index) => index + 1),
    );

    PREGNANCY_WEEKS.forEach(entry => {
      expect(entry.trimester).toBe(
        entry.week <= 13 ? 1 : entry.week <= 27 ? 2 : 3,
      );
      expect(entry.development.length).toBeGreaterThanOrEqual(2);
      expect(entry.tips.length).toBeGreaterThanOrEqual(2);
    });
  });

  test('returns the requested week and clamps out-of-range values', () => {
    expect(getPregnancyWeek(14).week).toBe(14);
    expect(getPregnancyWeek(0).week).toBe(1);
    expect(getPregnancyWeek(41).week).toBe(40);
  });
});
