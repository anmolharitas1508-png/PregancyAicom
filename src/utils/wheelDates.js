// Date helpers for WheelDatePicker. Dates are plain {y, m, d} parts (month
// 1-12) built from LOCAL date parts, and strings are always "YYYY-MM-DD".
// toISOString() is never used: in India (UTC+5:30) it can shift a date by
// one day.

const DAY_MS = 24 * 60 * 60 * 1000;

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const WHEEL_VARIANTS = ['dob', 'future', 'past_recent', 'general'];

const pad = number => String(number).padStart(2, '0');

export const daysInMonth = (year, month) => new Date(year, month, 0).getDate();

const isValidParts = (y, m, d) =>
  Number.isInteger(y) &&
  Number.isInteger(m) &&
  Number.isInteger(d) &&
  m >= 1 &&
  m <= 12 &&
  d >= 1 &&
  d <= daysInMonth(y, m);

// Accepts "YYYY-MM-DD", "DD/MM/YYYY" or a Date (local parts); else null.
export const parseYmd = value => {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime())
      ? null
      : {y: value.getFullYear(), m: value.getMonth() + 1, d: value.getDate()};
  }
  if (typeof value !== 'string') {
    return null;
  }
  const iso = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const display = value.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  const parts = iso
    ? [Number(iso[1]), Number(iso[2]), Number(iso[3])]
    : display
    ? [Number(display[3]), Number(display[2]), Number(display[1])]
    : null;
  if (!parts || !isValidParts(...parts)) {
    return null;
  }
  return {y: parts[0], m: parts[1], d: parts[2]};
};

export const toYmd = ({y, m, d}) => `${y}-${pad(m)}-${pad(d)}`;

export const todayYmd = (now = new Date()) => parseYmd(now);

// Negative when a is before b.
export const compareYmd = (a, b) =>
  (a.y - b.y) * 10000 + (a.m - b.m) * 100 + (a.d - b.d);

export const sameYmd = (a, b) => Boolean(a && b) && compareYmd(a, b) === 0;

// Calendar-day difference (b - a). Date.UTC is used only as arithmetic on
// the parts, so no time zone is involved.
export const daysBetweenYmd = (a, b) =>
  Math.round(
    (Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / DAY_MS,
  );

export const addDaysYmd = (date, days) =>
  parseYmd(new Date(date.y, date.m - 1, date.d + days));

// Adds months, keeping the day where possible (31 Jan + 1 month = 28/29 Feb).
export const addMonthsYmd = (date, months) => {
  const total = date.y * 12 + (date.m - 1) + months;
  const y = Math.floor(total / 12);
  const m = (total % 12) + 1;
  return {y, m, d: Math.min(date.d, daysInMonth(y, m))};
};

export const addYearsYmd = (date, years) => {
  const y = date.y + years;
  return {y, m: date.m, d: Math.min(date.d, daysInMonth(y, date.m))};
};

export const clampDay = date => ({
  ...date,
  d: Math.min(date.d, daysInMonth(date.y, date.m)),
});

export const clampYmd = (date, {min, max}) =>
  compareYmd(date, min) < 0 ? min : compareYmd(date, max) > 0 ? max : date;

export const formatLongDate = date =>
  date ? `${date.d} ${MONTH_NAMES[date.m - 1]} ${date.y}` : '';

export const ageOn = (birth, today) => {
  let age = today.y - birth.y;
  if (today.m < birth.m || (today.m === birth.m && today.d < birth.d)) {
    age -= 1;
  }
  return age;
};

// Allowed range for a variant. Explicit minimum/maximum dates win over the
// variant defaults.
export const resolveRange = (variant, minimumDate, maximumDate, today) => {
  const defaults = {
    dob: {min: addYearsYmd(today, -55), max: addYearsYmd(today, -18)},
    future: {min: today, max: addDaysYmd(today, 280)},
    past_recent: {min: addDaysYmd(today, -280), max: today},
    general: {min: addYearsYmd(today, -10), max: addYearsYmd(today, 10)},
  }[WHEEL_VARIANTS.includes(variant) ? variant : 'general'];
  const min = parseYmd(minimumDate) || defaults.min;
  const max = parseYmd(maximumDate) || defaults.max;
  // A reversed range would leave the wheels empty: fall back to the defaults.
  return compareYmd(min, max) <= 0 ? {min, max} : defaults;
};

// Where the wheels start when there is no saved value yet.
export const defaultDateFor = (variant, range, today) =>
  clampYmd(variant === 'dob' ? addYearsYmd(today, -25) : today, range);

// The pink badge on the summary card.
export const badgeFor = (variant, date, today) => {
  if (!date) {
    return null;
  }
  if (variant === 'dob') {
    return {value: String(Math.max(0, ageOn(date, today))), caption: 'years'};
  }
  const daysAway = daysBetweenYmd(today, date);
  if (variant === 'future') {
    const weeksUntil = Math.floor(Math.max(0, daysAway) / 7);
    const weeksPregnant = Math.min(42, Math.max(0, 40 - weeksUntil));
    return {value: String(weeksPregnant), caption: 'weeks'};
  }
  if (variant === 'past_recent') {
    return {value: String(Math.max(0, -daysAway)), caption: 'days ago'};
  }
  if (daysAway === 0) {
    return {value: '0', caption: 'today'};
  }
  return daysAway < 0
    ? {value: String(-daysAway), caption: daysAway === -1 ? 'day ago' : 'days ago'}
    : {value: String(daysAway), caption: daysAway === 1 ? 'day to go' : 'days to go'};
};

// Quick-jump chips. Each has either a target date or a decade (dob).
export const chipsFor = (variant, range, today) => {
  if (variant === 'dob') {
    const chips = [];
    const firstDecade = Math.floor(range.min.y / 10) * 10;
    for (let decade = firstDecade; decade <= range.max.y; decade += 10) {
      chips.push({key: `${decade}s`, label: `${decade}s`, decade});
    }
    return chips;
  }
  const candidates = {
    future: [
      {key: 'this-month', label: 'This month', date: today},
      {key: 'plus-3', label: '+3 months', date: addMonthsYmd(today, 3)},
      {key: 'plus-6', label: '+6 months', date: addMonthsYmd(today, 6)},
    ],
    past_recent: [
      {key: 'this-week', label: 'This week', date: today},
      {key: 'two-weeks', label: '2 weeks ago', date: addDaysYmd(today, -14)},
      {key: 'one-month', label: '1 month ago', date: addMonthsYmd(today, -1)},
    ],
    general: [
      {key: 'today', label: 'Today', date: today},
      {key: 'yesterday', label: 'Yesterday', date: addDaysYmd(today, -1)},
      {key: 'next-week', label: 'Next week', date: addDaysYmd(today, 7)},
    ],
  }[variant] || [];
  return candidates.filter(
    chip =>
      compareYmd(chip.date, range.min) >= 0 &&
      compareYmd(chip.date, range.max) <= 0,
  );
};

export const isChipActive = (chip, variant, date) => {
  if (!date) {
    return false;
  }
  if (chip.decade !== undefined) {
    return date.y >= chip.decade && date.y <= chip.decade + 9;
  }
  if (variant === 'future') {
    return date.y === chip.date.y && date.m === chip.date.m;
  }
  return sameYmd(date, chip.date);
};

// The date a chip moves the wheels to.
export const chipTarget = (chip, current, range) => {
  if (chip.decade === undefined) {
    return chip.date;
  }
  const year = Math.min(Math.max(chip.decade, range.min.y), range.max.y);
  return clampYmd(clampDay({...current, y: year}), range);
};

// Out-of-range message, or '' when the date is allowed. `messages` can
// override the text ({beforeMin, afterMax}), e.g. with the server's own.
export const rangeError = (variant, date, range, today, messages = {}) => {
  if (!date) {
    return '';
  }
  if (compareYmd(date, range.min) < 0) {
    if (messages.beforeMin) return messages.beforeMin;
    if (variant === 'dob') {
      return `Please enter an age of ${ageOn(range.min, today)} or under.`;
    }
    if (sameYmd(range.min, today)) {
      return variant === 'future'
        ? 'The due date cannot be in the past.'
        : 'Choose today or a later date.';
    }
    return `Choose a date on or after ${formatLongDate(range.min)}.`;
  }
  if (compareYmd(date, range.max) > 0) {
    if (messages.afterMax) return messages.afterMax;
    if (variant === 'dob') {
      return `You must be at least ${ageOn(range.max, today)} years old.`;
    }
    if (sameYmd(range.max, today)) {
      return 'This date cannot be in the future.';
    }
    if (variant === 'future') {
      return 'The due date must be within 40 weeks from today.';
    }
    return `Choose a date on or before ${formatLongDate(range.max)}.`;
  }
  return '';
};
