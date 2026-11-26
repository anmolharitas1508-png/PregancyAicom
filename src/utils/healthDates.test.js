import {
  getCycleSummary,
  getCyclePatternInsight,
  getBabySizeComparison,
  getExpectedPeriodDates,
  getFertilityEstimate,
  getPregnancyProgress,
  getTrimesterProgress,
  formatDisplayDate,
  parseDate,
  toStorageDate,
} from './healthDates';
 
describe('health date helpers', () => {
  test('calculates cycle day and estimated next period from saved dates', () => {
    const summary = getCycleSummary(
      [{startDate: '2026-03-01'}],
      28,
      new Date(2026, 2, 12),
    );

    expect(summary.cycleDay).toBe(12);
    expect(summary.nextPeriod.toISOString().slice(0, 10)).toBe('2026-03-29');
    expect(summary.delayedDays).toBe(0);
    expect(summary.daysUntilPeriod).toBe(17);
  });

  test('counts delay days once the predicted period date has passed', () => {
    const summary = getCycleSummary(
      [{startDate: '2026-03-01'}],
      28,
      new Date(2026, 2, 31),
    );

    expect(summary.nextPeriod.toISOString().slice(0, 10)).toBe('2026-03-29');
    expect(summary.delayedDays).toBe(2);
    expect(summary.daysUntilPeriod).toBe(0);
  });

  test('projects period days for each cycle in the visible calendar range', () => {
    const expectedDates = getExpectedPeriodDates(
      [{startDate: '2026-01-01'}],
      28,
      5,
      parseDate('2026-02-01'),
      parseDate('2026-03-31'),
    );

    expect(expectedDates).toEqual([
      '2026-02-01',
      '2026-02-02',
      '2026-02-26',
      '2026-02-27',
      '2026-02-28',
      '2026-03-01',
      '2026-03-02',
      '2026-03-26',
      '2026-03-27',
      '2026-03-28',
      '2026-03-29',
      '2026-03-30',
    ]);
  });

  test('uses the configured cycle length when saved dates are implausibly close', () => {
    const expectedDates = getExpectedPeriodDates(
      [
        {startDate: '2026-01-01'},
        {startDate: '2026-01-08'},
        {startDate: '2026-01-15'},
      ],
      28,
      5,
      parseDate('2026-01-16'),
      parseDate('2026-02-28'),
    );

    expect(expectedDates).toEqual([
      '2026-02-12',
      '2026-02-13',
      '2026-02-14',
      '2026-02-15',
      '2026-02-16',
    ]);
  });

  test('does not let duplicate period logs distort cycle length', () => {
    const summary = getCycleSummary(
      [
        {startDate: '2026-01-01'},
        {startDate: '2026-01-29'},
        {startDate: '2026-01-29'},
      ],
      30,
      new Date(2026, 1, 10),
    );

    expect(summary.averageLength).toBe(28);
    expect(summary.nextPeriod.toISOString().slice(0, 10)).toBe('2026-02-26');
  });

  test('identifies a cycle outside common ranges for clinician follow-up', () => {
    const summary = getCycleSummary(
      [{startDate: '2026-01-01'}, {startDate: '2026-02-15'}],
      28,
      new Date(2026, 1, 20),
    );

    expect(summary.averageLength).toBe(45);
    expect(summary.irregular).toBe(true);
  });

  test('summarizes logged cycle history without making a diagnosis', () => {
    const insight = getCyclePatternInsight(
      [
        {startDate: '2026-01-01'},
        {startDate: '2026-01-29'},
        {startDate: '2026-02-26'},
      ],
      30,
    );

    expect(insight.title).toBe('Your recent cycle pattern');
    expect(insight.message).toContain('2 logged cycle intervals averaged 28 days');
    expect(insight.cycleLengths).toEqual([28, 28]);
    expect(insight.irregular).toBe(false);
  });

  test('estimates ovulation and fertile dates before the next period', () => {
    const estimate = getFertilityEstimate(
      [{startDate: '2026-03-01'}],
      28,
      new Date(2026, 2, 5),
    );

    expect(estimate.ovulation.toISOString().slice(0, 10)).toBe('2026-03-15');
    expect(estimate.fertileStart.toISOString().slice(0, 10)).toBe('2026-03-10');
    expect(estimate.fertileEnd.toISOString().slice(0, 10)).toBe('2026-03-16');
  });

  test('does not show a future fertility estimate when the predicted period is late', () => {
    expect(
      getFertilityEstimate(
        [{startDate: '2026-03-01'}],
        28,
        new Date(2026, 3, 2),
      ),
    ).toBeNull();
  });

  test('reports irregular logged cycle intervals', () => {
    const insight = getCyclePatternInsight(
      [{startDate: '2026-01-01'}, {startDate: '2026-01-22'}, {startDate: '2026-03-02'}],
      28,
    );

    expect(insight.cycleLengths).toEqual([21, 39]);
    expect(insight.irregular).toBe(true);
  });

  test('asks for more logs before describing cycle patterns', () => {
    const insight = getCyclePatternInsight([{startDate: '2026-01-01'}], 30);

    expect(insight.message).toContain('30-day cycle');
    expect(insight.message).toContain('Log another period');
  });

  test('calculates pregnancy week and trimester from due date', () => {
    const progress = getPregnancyProgress(
      '2026-09-17',
      new Date(2026, 2, 12),
    );
    

    expect(progress.week).toBe(14);
    expect(progress.day).toBe(0);
    expect(progress.trimester).toBe('Second');
  });

  test('returns an approximate baby size for the current pregnancy week', () => {
    expect(getBabySizeComparison(12)).toBe('a lime');
    expect(getBabySizeComparison(13)).toBe('an avocado');
    expect(getBabySizeComparison(41)).toBe('a pumpkin');
    expect(getBabySizeComparison(0)).toBeNull();
  });

  test('calculates trimester progress and validates the pregnancy day', () => {
    expect(getTrimesterProgress(1, 0)).toBe(0);
    expect(getTrimesterProgress(14, 0)).toBe(0);
    expect(getTrimesterProgress(28, 0)).toBe(0);
    expect(getTrimesterProgress(41, 0)).toBe(1);
    expect(getTrimesterProgress(14, 7)).toBeNull();
  });

  test('rejects impossible dates and due dates outside the pregnancy range', () => {
    expect(parseDate('2026-02-30')).toBeNull();
    expect(getPregnancyProgress('not-a-date', new Date(2026, 2, 12))).toBeNull();
  });

  test('parses and displays dates in DD/MM/YYYY while preserving ISO storage support', () => {
    expect(parseDate('05/03/2026')?.toISOString().slice(0, 10)).toBe(
      '2026-03-05',
    );
    expect(formatDisplayDate(parseDate('2026-03-05'))).toBe('05/03/2026');
    expect(parseDate('31/02/2026')).toBeNull();
    expect(formatDisplayDate(parseDate('05/03/2026'))).toBe('05/03/2026');
    expect(toStorageDate('05/03/2026')).toBe('2026-03-05');
    expect(toStorageDate('2026-03-05')).toBe('2026-03-05');
  });
});
