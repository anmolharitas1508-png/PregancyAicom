import {
  chartSeries,
  chartYAxis,
  getWeightChart,
  formatExpectedRange,
  formatWeight,
  getWeightDashboard,
  latestRangeStatus,
  rangeMessageFor,
} from './weightService';
import {apiRequest} from './apiClient';

jest.mock('./apiClient', () => ({apiRequest: jest.fn()}));

const rules = {
  within_range_message: 'Within the usual range for this week',
  below_range_message: 'Outside the usual range for this week',
  above_range_message: 'Outside the usual range for this week (above)',
};

test('getWeightDashboard calls GET /weights/dashboard', async () => {
  apiRequest.mockResolvedValue({week: 14});
  await expect(getWeightDashboard()).resolves.toEqual({week: 14});
  expect(apiRequest).toHaveBeenCalledWith('/weights/dashboard');
});

test('formatWeight shows the preferred unit and signs gains', () => {
  expect(formatWeight(64.2)).toBe('64.2 kg');
  expect(formatWeight(64.2, 'lb')).toBe('141.5 lb');
  expect(formatWeight(0.4, 'kg', {signed: true})).toBe('+0.4 kg');
  expect(formatWeight(-0.3, 'kg', {signed: true})).toBe('-0.3 kg');
  expect(formatWeight(null)).toBe('');
});

test('formatExpectedRange needs both bounds', () => {
  expect(formatExpectedRange({lower_kg: 70.9, upper_kg: 72.5})).toBe(
    '70.9–72.5 kg',
  );
  expect(formatExpectedRange({lower_kg: null, upper_kg: 72.5})).toBe('');
  expect(formatExpectedRange(null)).toBe('');
});

test('latestRangeStatus prefers the backend status, else compares', () => {
  const expected = {lower_kg: 70.9, upper_kg: 72.5};
  expect(
    latestRangeStatus({
      current_kg: 80,
      expected,
      latest_entries: [{status: 'within'}],
    }),
  ).toBe('within');
  expect(latestRangeStatus({current_kg: 69, expected})).toBe('below');
  expect(latestRangeStatus({current_kg: 73, expected})).toBe('above');
  expect(latestRangeStatus({current_kg: 71, expected})).toBe('within');
  expect(latestRangeStatus({current_kg: null, expected})).toBeNull();
});

test('getWeightChart calls GET /weights/chart', async () => {
  apiRequest.mockResolvedValue({points: []});
  await getWeightChart();
  expect(apiRequest).toHaveBeenCalledWith('/weights/chart');
});

test('chartSeries keeps valid points and the band only when available', () => {
  const chart = {
    points: [
      {date: '2026-11-30', week: 13, kg: 71, status: 'within'},
      {date: '2026-12-07', week: null, kg: 71.5, status: 'within'},
    ],
    band: {
      available: true,
      weeks: [
        {week: 0, lower_kg: 70, upper_kg: 70},
        {week: 1, lower_kg: null, upper_kg: 70.2},
      ],
    },
  };
  const series = chartSeries(chart);
  expect(series.points).toEqual([expect.objectContaining({week: 13, value: 71})]);
  expect(series.band).toEqual([{week: 0, lower: 70, upper: 70}]);
  expect(chartSeries({...chart, band: {...chart.band, available: false}}).band)
    .toEqual([]);
  expect(chartSeries(chart, 'lb').points[0].value).toBe(156.5);
});

test('chartYAxis rounds the range and spaces the ticks evenly', () => {
  const axis = chartYAxis({
    points: [{value: 71.2}],
    band: [
      {lower: 70, upper: 70},
      {lower: 80.7, upper: 86.5},
    ],
  });
  expect(axis.min).toBeLessThanOrEqual(70);
  expect(axis.max).toBeGreaterThanOrEqual(86.5);
  expect(axis.ticks.length).toBeGreaterThanOrEqual(3);
  expect(axis.ticks.length).toBeLessThanOrEqual(5);
  expect(chartYAxis({points: [], band: []})).toBeNull();
});

test('rangeMessageFor returns the backend message as given', () => {
  expect(rangeMessageFor(rules, 'within')).toBe(rules.within_range_message);
  expect(rangeMessageFor(rules, 'above')).toBe(rules.above_range_message);
  expect(rangeMessageFor(rules, null)).toBe('');
});

describe('weight entries', () => {
  const {
    addWeight,
    deleteWeight,
    listWeights,
    newIdempotencyKey,
    updateWeight,
    weightEntryChanges,
  } = require('./weightService');

  test('addWeight sends kg, the note or null, and the Idempotency-Key', async () => {
    apiRequest.mockResolvedValue({});
    await addWeight({date: '2026-12-07', kg: 70.2, note: '  '}, 'key-1');
    expect(apiRequest).toHaveBeenLastCalledWith('/weights', {
      method: 'POST',
      body: {date: '2026-12-07', value: 70.2, unit: 'kg', note: null},
      headers: {'Idempotency-Key': 'key-1'},
    });
  });

  test('updateWeight and deleteWeight use the entry id', async () => {
    apiRequest.mockResolvedValue({});
    await updateWeight('a/b', {note: 'x'});
    expect(apiRequest).toHaveBeenLastCalledWith('/weights/a%2Fb', {
      method: 'PATCH',
      body: {note: 'x'},
    });
    await deleteWeight('id-1');
    expect(apiRequest).toHaveBeenLastCalledWith('/weights/id-1', {
      method: 'DELETE',
    });
  });

  test('listWeights sends only the chosen filters and the cursor', async () => {
    apiRequest.mockResolvedValue({items: []});
    await listWeights();
    expect(apiRequest).toHaveBeenLastCalledWith('/weights?sort=newest&limit=20');
    await listWeights({
      sort: 'lightest',
      cursor: 'abc=',
      trimester: 2,
      status: 'above',
    });
    expect(apiRequest).toHaveBeenLastCalledWith(
      '/weights?sort=lightest&limit=20&cursor=abc%3D&trimester=2&status=above',
    );
  });

  test('weightEntryChanges keeps only what changed', () => {
    const saved = {date: '2026-12-07', kg: 70, note: 'old'};
    expect(weightEntryChanges(saved, {date: '2026-12-07', kg: 70, note: 'old'}))
      .toEqual({});
    expect(weightEntryChanges(saved, {date: '2026-12-06', kg: 70.5, note: ''}))
      .toEqual({date: '2026-12-06', value: 70.5, unit: 'kg', note: null});
  });

  test('newIdempotencyKey looks like a UUID and differs each time', () => {
    const key = newIdempotencyKey();
    expect(key).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    expect(newIdempotencyKey()).not.toBe(key);
  });
});
