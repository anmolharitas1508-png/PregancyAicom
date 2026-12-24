import {
  addMonthsYmd,
  badgeFor,
  chipTarget,
  chipsFor,
  clampDay,
  daysInMonth,
  defaultDateFor,
  formatLongDate,
  isChipActive,
  parseYmd,
  rangeError,
  resolveRange,
  toYmd,
  todayYmd,
} from './wheelDates';

const today = {y: 2026, m: 12, d: 3};

describe('wheel date helpers', () => {
  test('round-trips YYYY-MM-DD and reads DD/MM/YYYY', () => {
    expect(toYmd(parseYmd('1995-04-12'))).toBe('1995-04-12');
    expect(toYmd(parseYmd('12/04/1995'))).toBe('1995-04-12');
    expect(parseYmd('1995-02-30')).toBeNull();
    expect(parseYmd('')).toBeNull();
    expect(parseYmd(null)).toBeNull();
  });

  test('uses local date parts, so late-night India time keeps the day', () => {
    // 00:30 on 1 Jan 2027 in India is still 31 Dec 2026 in UTC.
    const lateNight = new Date(2027, 0, 1, 0, 30);
    expect(toYmd(todayYmd(lateNight))).toBe('2027-01-01');
  });

  test('knows leap years and clamps an invalid day', () => {
    expect(daysInMonth(2024, 2)).toBe(29);
    expect(daysInMonth(2025, 2)).toBe(28);
    expect(clampDay({y: 2025, m: 2, d: 31})).toEqual({y: 2025, m: 2, d: 28});
    expect(addMonthsYmd({y: 2026, m: 1, d: 31}, 1)).toEqual({y: 2026, m: 2, d: 28});
  });

  test('formats the summary date', () => {
    expect(formatLongDate({y: 1995, m: 4, d: 12})).toBe('12 April 1995');
  });

  test('variant ranges and their defaults', () => {
    const dob = resolveRange('dob', undefined, undefined, today);
    expect(toYmd(dob.min)).toBe('1971-12-03');
    expect(toYmd(dob.max)).toBe('2008-12-03');
    expect(toYmd(defaultDateFor('dob', dob, today))).toBe('2001-12-03');

    const future = resolveRange('future', undefined, undefined, today);
    expect(toYmd(future.min)).toBe('2026-12-03');
    expect(toYmd(future.max)).toBe('2027-09-09');

    const past = resolveRange('past_recent', undefined, undefined, today);
    expect(toYmd(past.min)).toBe('2026-02-26');
    expect(toYmd(past.max)).toBe('2026-12-03');

    const custom = resolveRange('dob', '1980-01-01', '2000-12-31', today);
    expect(toYmd(custom.min)).toBe('1980-01-01');
  });

  test('badges: age, weeks pregnant, days ago', () => {
    expect(badgeFor('dob', {y: 1995, m: 4, d: 12}, today)).toEqual({
      value: '31',
      caption: 'years',
    });
    // Due in exactly 20 weeks -> 20 weeks pregnant.
    expect(badgeFor('future', {y: 2027, m: 4, d: 22}, today)).toEqual({
      value: '20',
      caption: 'weeks',
    });
    expect(badgeFor('past_recent', {y: 2026, m: 11, d: 19}, today)).toEqual({
      value: '14',
      caption: 'days ago',
    });
    expect(badgeFor('general', today, today)).toEqual({value: '0', caption: 'today'});
    expect(badgeFor('dob', null, today)).toBeNull();
  });

  test('dob chips are decades inside the allowed range', () => {
    const range = resolveRange('dob', undefined, undefined, today);
    const chips = chipsFor('dob', range, today);
    expect(chips.map(chip => chip.label)).toEqual([
      '1970s',
      '1980s',
      '1990s',
      '2000s',
    ]);
    const target = chipTarget(chips[0], {y: 1995, m: 4, d: 12}, range);
    // 1970 is before the range: the year is clamped to the earliest allowed.
    expect(toYmd(target)).toBe('1971-12-03');
    expect(isChipActive(chips[2], 'dob', {y: 1995, m: 4, d: 12})).toBe(true);
  });

  test('future and past chips', () => {
    const future = chipsFor(
      'future',
      resolveRange('future', undefined, undefined, today),
      today,
    );
    expect(future.map(chip => chip.label)).toEqual([
      'This month',
      '+3 months',
      '+6 months',
    ]);
    expect(toYmd(future[1].date)).toBe('2027-03-03');

    const past = chipsFor(
      'past_recent',
      resolveRange('past_recent', undefined, undefined, today),
      today,
    );
    expect(past.map(chip => toYmd(chip.date))).toEqual([
      '2026-12-03',
      '2026-11-19',
      '2026-11-03',
    ]);
  });

  test('out-of-range errors, with server messages taking priority', () => {
    const dob = resolveRange('dob', undefined, undefined, today);
    expect(rangeError('dob', {y: 2015, m: 1, d: 1}, dob, today)).toBe(
      'You must be at least 18 years old.',
    );
    expect(rangeError('dob', {y: 1960, m: 1, d: 1}, dob, today)).toMatch(/55/);
    expect(
      rangeError('dob', {y: 2015, m: 1, d: 1}, dob, today, {
        afterMax: 'Too young',
      }),
    ).toBe('Too young');

    const future = resolveRange('future', undefined, undefined, today);
    expect(rangeError('future', {y: 2026, m: 11, d: 1}, future, today)).toMatch(
      /past/,
    );
    expect(rangeError('future', {y: 2026, m: 12, d: 25}, future, today)).toBe('');
    expect(rangeError('future', null, future, today)).toBe('');
  });
});
