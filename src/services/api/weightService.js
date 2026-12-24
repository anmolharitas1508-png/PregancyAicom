import {apiRequest} from './apiClient';
export {newIdempotencyKey} from './idempotency';

const KG_TO_LB = 2.20462;

// GET /weights/dashboard: everything the top of the weight screen shows.
// `week` and `weeks_to_go` are null until a pregnancy is added.
export const getWeightDashboard = () => apiRequest('/weights/dashboard');

export const WEIGHT_MIN_KG = 30;
export const WEIGHT_MAX_KG = 300;
export const WEIGHT_NOTE_MAX_LENGTH = 280;
export const WEIGHT_PAGE_SIZE = 20;

export const WEIGHT_SORTS = [
  {value: 'newest', label: 'Newest'},
  {value: 'oldest', label: 'Oldest'},
  {value: 'heaviest', label: 'Heaviest'},
  {value: 'lightest', label: 'Lightest'},
];
export const WEIGHT_TRIMESTERS = [
  {value: null, label: 'All weeks'},
  {value: 1, label: 'Trimester 1'},
  {value: 2, label: 'Trimester 2'},
  {value: 3, label: 'Trimester 3'},
];
export const WEIGHT_STATUSES = [
  {value: null, label: 'Any range'},
  {value: 'within', label: 'Within'},
  {value: 'below', label: 'Below'},
  {value: 'above', label: 'Above'},
];

// POST /weights. The app always sends kg (the picker converts lb to kg).
// Response: {entry, dashboard}. Daily limit: error code WEIGHT_DAILY_LIMIT.
export const addWeight = ({date, kg, note}, idempotencyKey) =>
  apiRequest('/weights', {
    method: 'POST',
    body: {
      ...(date ? {date} : {}),
      value: kg,
      unit: 'kg',
      note: note?.trim() || null,
    },
    headers: idempotencyKey ? {'Idempotency-Key': idempotencyKey} : undefined,
  });

// GET /weights/{id}: one entry (404 for another user's).
export const getWeight = id => apiRequest(`/weights/${encodeURIComponent(id)}`);

// PATCH /weights/{id} with only the changed fields. Response: {entry, dashboard}.
export const updateWeight = (id, fields) =>
  apiRequest(`/weights/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: fields,
  });

// DELETE /weights/{id}. Response: {entry: null, dashboard}.
export const deleteWeight = id =>
  apiRequest(`/weights/${encodeURIComponent(id)}`, {method: 'DELETE'});

// GET /weights: one page of entries. Send `next_cursor` back as `cursor`
// for the next page (null on the last one). `total` counts every match.
export const listWeights = ({
  sort = 'newest',
  cursor,
  limit = WEIGHT_PAGE_SIZE,
  trimester,
  weekFrom,
  weekTo,
  status,
} = {}) => {
  const params = [
    ['sort', sort],
    ['limit', limit],
    ['cursor', cursor],
    ['trimester', trimester],
    ['week_from', weekFrom],
    ['week_to', weekTo],
    ['status', status],
  ]
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(
      ([key, value]) =>
        `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`,
    )
    .join('&');
  return apiRequest(`/weights?${params}`);
};

export const isDailyLimitError = error => error?.code === 'WEIGHT_DAILY_LIMIT';

// The PATCH body for an edited entry: only what differs from `entry`.
export const weightEntryChanges = (entry, {date, kg, note}) => {
  const fields = {};
  if (date && date !== entry?.date) {
    fields.date = date;
  }
  if (typeof kg === 'number' && kg !== entry?.kg) {
    fields.value = kg;
    fields.unit = 'kg';
  }
  const cleanNote = note?.trim() || null;
  if (cleanNote !== (entry?.note?.trim() || null)) {
    fields.note = cleanNote;
  }
  return fields;
};

// A weight entry in the preferred unit, using the backend's own lb value.
export const entryWeightText = (entry, unit = 'kg') =>
  unit === 'lb' && typeof entry?.lb === 'number'
    ? `${entry.lb} lb`
    : formatWeight(entry?.kg, unit);

// GET /weights/chart: every entry of the active pregnancy (oldest first) and
// the expected band for weeks 0–42. Draw the band only when band.available.
export const getWeightChart = () => apiRequest('/weights/chart');

// GET /weights/expected-ranges: the chart band on its own (GET /weights/chart
// already includes it as `band`).
export const getExpectedWeightRanges = () =>
  apiRequest('/weights/expected-ranges');

export const kgToUnit = (kg, unit = 'kg') =>
  unit === 'lb' ? Math.round(kg * KG_TO_LB * 10) / 10 : kg;

// The chart's drawable parts in the given unit: points with a numeric week
// and weight (oldest first), and the band weeks when the band is available.
export const chartSeries = (chart, unit = 'kg') => {
  const isNum = value => typeof value === 'number' && Number.isFinite(value);
  const points = (Array.isArray(chart?.points) ? chart.points : [])
    .filter(point => isNum(point?.week) && isNum(point?.kg))
    .map(point => ({...point, value: kgToUnit(point.kg, unit)}));
  const band =
    chart?.band?.available && Array.isArray(chart.band.weeks)
      ? chart.band.weeks
          .filter(
            item =>
              isNum(item?.week) && isNum(item?.lower_kg) && isNum(item?.upper_kg),
          )
          .map(item => ({
            week: item.week,
            lower: kgToUnit(item.lower_kg, unit),
            upper: kgToUnit(item.upper_kg, unit),
          }))
      : [];
  return {points, band};
};

const NICE_STEPS = [0.5, 1, 2, 5, 10, 20, 50];

// The y-axis: a rounded min/max around every point and band value, with
// 3–5 evenly spaced ticks.
export const chartYAxis = ({points, band}) => {
  const values = [
    ...points.map(point => point.value),
    ...band.flatMap(item => [item.lower, item.upper]),
  ];
  if (!values.length) {
    return null;
  }
  let low = Math.min(...values);
  let high = Math.max(...values);
  if (high - low < 2) {
    low -= 1;
    high += 1;
  }
  const step =
    NICE_STEPS.find(candidate => (high - low) / candidate <= 4) || 100;
  const min = Math.floor(low / step) * step;
  const max = Math.ceil(high / step) * step;
  const ticks = [];
  for (let tick = min; tick <= max + step / 2; tick += step) {
    ticks.push(Math.round(tick * 10) / 10);
  }
  return {min, max, ticks};
};

const roundOne = value => Math.round(value * 10) / 10;

// A kg value in the user's preferred unit, e.g. "64.2 kg" or "141.5 lb".
// `signed` adds "+" to gains (for "change since last"). null → ''.
export const formatWeight = (kg, unit = 'kg', {signed = false} = {}) => {
  if (typeof kg !== 'number' || !Number.isFinite(kg)) {
    return '';
  }
  const value = roundOne(unit === 'lb' ? kg * KG_TO_LB : kg);
  const sign = signed && value > 0 ? '+' : '';
  return `${sign}${value} ${unit === 'lb' ? 'lb' : 'kg'}`;
};

// The expected range for the week, e.g. "70.9–72.5 kg", or '' when the
// backend has none (no pregnancy yet).
export const formatExpectedRange = (expected, unit = 'kg') => {
  if (
    typeof expected?.lower_kg !== 'number' ||
    typeof expected?.upper_kg !== 'number'
  ) {
    return '';
  }
  const lower = formatWeight(expected.lower_kg, unit).split(' ')[0];
  return `${lower}–${formatWeight(expected.upper_kg, unit)}`;
};

// Where the latest weight sits against this week's expected range:
// 'within' | 'below' | 'above' | null. The backend's own status on the
// latest entry wins; otherwise it is worked out from current_kg.
export const latestRangeStatus = dashboard => {
  const status = dashboard?.latest_entries?.[0]?.status;
  if (status === 'within' || status === 'below' || status === 'above') {
    return status;
  }
  const kg = dashboard?.current_kg;
  const {lower_kg: lower, upper_kg: upper} = dashboard?.expected || {};
  if (
    typeof kg !== 'number' ||
    typeof lower !== 'number' ||
    typeof upper !== 'number'
  ) {
    return null;
  }
  return kg < lower ? 'below' : kg > upper ? 'above' : 'within';
};

// The backend's message for a range status, shown exactly as given.
export const rangeMessageFor = (rules, status) =>
  (status && rules?.[`${status}_range_message`]) || '';
