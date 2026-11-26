const DAY_MS = 24 * 60 * 60 * 1000;

export const formatDate = date => {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const formatUtcDate = date => {
  const year = date.getUTCFullYear();
  const month = `${date.getUTCMonth() + 1}`.padStart(2, '0');
  const day = `${date.getUTCDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const formatDisplayDate = date => {
  if (!date) {
    return '';
  }
  const day = `${date.getUTCDate()}`.padStart(2, '0');
  const month = `${date.getUTCMonth() + 1}`.padStart(2, '0');
  return `${day}/${month}/${date.getUTCFullYear()}`;
};

export const parseDate = value => {
  if (typeof value !== 'string') {
    return null;
  }
  const isoMatch = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const displayMatch = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!isoMatch && !displayMatch) {
    return null;
  }
  const [year, month, day] = isoMatch
    ? isoMatch.slice(1).map(Number)
    : [
        Number(displayMatch[3]),
        Number(displayMatch[2]),
        Number(displayMatch[1]),
      ];
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date;
};

// Age in completed years on `today` (defaults to now), using full
// day/month/year. Returns null for an empty, invalid or future date.
// `dateOfBirth` is a parseDate value (UTC midnight); `today` is a local Date.
export const calculateAge = (dateOfBirth, today = new Date()) => {
  const birth =
    dateOfBirth instanceof Date ? dateOfBirth : parseDate(dateOfBirth);
  if (!birth || Number.isNaN(birth.getTime())) {
    return null;
  }
  const birthYear = birth.getUTCFullYear();
  const birthMonth = birth.getUTCMonth();
  const birthDay = birth.getUTCDate();
  const todayYear = today.getFullYear();
  const todayMonth = today.getMonth();
  const todayDay = today.getDate();

  let age = todayYear - birthYear;
  if (
    todayMonth < birthMonth ||
    (todayMonth === birthMonth && todayDay < birthDay)
  ) {
    age -= 1;
  }
  return age < 0 ? null : age;
};

export const isAtLeastAge = (dateOfBirth, minimumAge, today = new Date()) => {
  const age = calculateAge(dateOfBirth, today);
  return age !== null && age >= minimumAge;
};

export const toStorageDate = value => {
  const date = parseDate(value);
  return date ? formatUtcDate(date) : '';
};

export const addDays = (date, days) =>
  new Date(date.getTime() + days * DAY_MS);

export const daysBetween = (from, to) =>
  Math.round((to.getTime() - from.getTime()) / DAY_MS);

const getUniquePeriodStarts = periods =>
  [...new Set(
    periods
      .map(period => period.startDate)
      .filter(date => parseDate(date)),
  )].sort();

export const getCycleSummary = (periods, cycleLength = 28, today = new Date()) => {
  const sortedStarts = getUniquePeriodStarts(periods);
  const latestStartDate = sortedStarts[sortedStarts.length - 1];
  if (!latestStartDate) {
    return {
      cycleDay: null,
      nextPeriod: null,
      averageLength: cycleLength,
      delayedDays: 0,
      daysUntilPeriod: 0,
      irregular: false,
    };
  }

  const latestStart = parseDate(latestStartDate);
  const todayUtc = new Date(
    Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()),
  );
  const cycleDay = Math.max(1, daysBetween(latestStart, todayUtc) + 1);
  const lengths = sortedStarts.slice(1).map((date, index) =>
    daysBetween(parseDate(sortedStarts[index]), parseDate(date)),
  );
  const averageLength = lengths.length
    ? Math.round(lengths.reduce((total, length) => total + length, 0) / lengths.length)
    : cycleLength;
  const nextPeriod = addDays(latestStart, averageLength);
  const delayedDays = Math.max(0, daysBetween(nextPeriod, todayUtc));
  const daysUntilPeriod = Math.max(0, daysBetween(todayUtc, nextPeriod));
  const irregular =
    averageLength < 21 ||
    averageLength > 35 ||
    lengths.some(length => Math.abs(length - averageLength) > 7);

  return {
    cycleDay,
    nextPeriod,
    averageLength,
    delayedDays,
    daysUntilPeriod,
    irregular,
  };
};

export const getExpectedPeriodDates = (
  periods,
  cycleLength,
  periodDurationDays,
  rangeStart,
  rangeEnd,
) => {
  const cycle = getCycleSummary(periods, cycleLength);
  const starts = getUniquePeriodStarts(periods);
  const latestStart = parseDate(starts[starts.length - 1]);
  const configuredCycleLength =
    Number.isInteger(cycleLength) && cycleLength >= 15 && cycleLength <= 60
      ? cycleLength
      : 28;
  const cycleDays =
    !cycle.irregular &&
    Number.isInteger(cycle.averageLength) &&
    cycle.averageLength >= 15 &&
    cycle.averageLength <= 60
      ? cycle.averageLength
      : configuredCycleLength;
  const bleedingDays =
    Number.isInteger(periodDurationDays) &&
    periodDurationDays >= 1 &&
    periodDurationDays <= 10
      ? periodDurationDays
      : 5;

  if (
    !latestStart ||
    !Number.isInteger(cycleDays) ||
    cycleDays < 1 ||
    !rangeStart ||
    !rangeEnd ||
    rangeEnd < rangeStart
  ) {
    return [];
  }

  const firstExpectedPeriod = addDays(latestStart, cycleDays);
  const daysUntilRange = daysBetween(firstExpectedPeriod, rangeStart);
  const firstCycleIndex = Math.max(
    0,
    Math.floor(daysUntilRange / cycleDays) - 1,
  );
  const expectedDates = new Set();

  for (let cycleIndex = firstCycleIndex; ; cycleIndex += 1) {
    const periodStart = addDays(
      firstExpectedPeriod,
      cycleIndex * cycleDays,
    );
    if (periodStart > rangeEnd) {
      break;
    }

    for (let day = 0; day < bleedingDays; day += 1) {
      const periodDate = addDays(periodStart, day);
      if (periodDate >= rangeStart && periodDate <= rangeEnd) {
        expectedDates.add(formatUtcDate(periodDate));
      }
    }
  }

  return [...expectedDates];
};

export const getFertilityEstimate = (
  periods,
  cycleLength = 28,
  today = new Date(),
) => {
  const cycle = getCycleSummary(periods, cycleLength, today);
  if (!cycle.nextPeriod || cycle.delayedDays > 0) {
    return null;
  }

  const ovulation = addDays(cycle.nextPeriod, -14);
  return {
    ovulation,
    fertileStart: addDays(ovulation, -5),
    fertileEnd: addDays(ovulation, 1),
  };
};

export const getCyclePatternInsight = (periods, cycleLength = 28) => {
  const sortedStarts = getUniquePeriodStarts(periods);
  const lengths = sortedStarts.slice(1).map((date, index) =>
    daysBetween(parseDate(sortedStarts[index]), parseDate(date)),
  );

  if (!lengths.length) {
    return {
      title: 'Keep logging to spot patterns',
      message: `Your current estimate uses a ${cycleLength}-day cycle. Log another period start date to compare cycle patterns.`,
      cycleLengths: [],
      irregular: false,
    };
  }

  const average = Math.round(
    lengths.reduce((total, length) => total + length, 0) / lengths.length,
  );
  const shortest = Math.min(...lengths);
  const longest = Math.max(...lengths);
  const irregular =
    average < 21 ||
    average > 35 ||
    lengths.some(length => Math.abs(length - average) > 7);

  return {
    title: 'Your recent cycle pattern',
    message:
      `Your ${lengths.length} logged cycle interval${lengths.length === 1 ? '' : 's'} ` +
      `averaged ${average} days (range ${shortest}–${longest} days). ` +
      'Future dates are estimates and may change as you log more periods.',
    cycleLengths: lengths,
    irregular,
  };
};

export const getPregnancyProgress = (dueDate, today = new Date()) => {
  const due = parseDate(dueDate);
  if (!due) {
    return null;
  }
  const todayUtc = new Date(
    Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()),
  );
  const daysPregnant = 280 - daysBetween(todayUtc, due);
  if (daysPregnant < 0 || daysPregnant > 300) {
    return null;
  }
  const week = Math.floor(daysPregnant / 7) + 1;
  const day = daysPregnant % 7;
  const trimester = week <= 13 ? 'First' : week <= 27 ? 'Second' : 'Third';
  return {week, day, trimester, dueDate: due};
};

export const getBabySizeComparison = week => {
  if (!Number.isInteger(week) || week < 1) {
    return null;
  }

  const comparisons = [
    {throughWeek: 4, size: 'a poppy seed'},
    {throughWeek: 8, size: 'a raspberry'},
    {throughWeek: 12, size: 'a lime'},
    {throughWeek: 16, size: 'an avocado'},
    {throughWeek: 20, size: 'a banana'},
    {throughWeek: 24, size: 'a corn cob'},
    {throughWeek: 28, size: 'an eggplant'},
    {throughWeek: 32, size: 'a squash'},
    {throughWeek: 36, size: 'a head of romaine lettuce'},
    {throughWeek: 40, size: 'a pumpkin'},
  ];

  return (
    comparisons.find(comparison => week <= comparison.throughWeek)?.size ||
    comparisons[comparisons.length - 1].size
  );
};

export const getTrimesterProgress = (week, day) => {
  if (
    !Number.isInteger(week) ||
    week < 1 ||
    !Number.isInteger(day) ||
    day < 0 ||
    day > 6
  ) {
    return null;
  }

  const startWeek = week <= 13 ? 1 : week <= 27 ? 14 : 28;
  const trimesterWeeks = week <= 13 ? 13 : week <= 27 ? 14 : 13;
  const elapsedWeeks = week - startWeek + day / 7;

  return Math.min(1, Math.max(0, elapsedWeeks / trimesterWeeks));
};
