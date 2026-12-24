import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import {Alert, StyleSheet, Text, View} from 'react-native';
import { WeightTrackerScreen } from './HealthTrackerScreens';
import HealthBottomSheet from '../../components/health/HealthBottomSheet';
import {ThemeProvider} from '../../state/ThemeContext';
import AsyncStorage from '@react-native-async-storage/async-storage';

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(() => Promise.resolve(null)),
    setItem: jest.fn(() => Promise.resolve()),
  },
}));

jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default,
);

const mockUpdateHealthData = jest.fn();
jest.mock('../../state/HealthDataContext', () => ({
  useHealthData: () => ({
    healthData: { weightLogs: [], prePregnancyWeightKg: null, weightKg: null },
    updateHealthData: mockUpdateHealthData,
    hydrated: true,
  }),
}));

jest.mock('../../services/api/weightService', () => ({
  ...jest.requireActual('../../services/api/weightService'),
  getWeightDashboard: jest.fn(),
  getWeightChart: jest.fn(),
  addWeight: jest.fn(),
  updateWeight: jest.fn(),
  deleteWeight: jest.fn(),
}));
const {
  addWeight,
  deleteWeight,
  getWeightChart,
  getWeightDashboard,
  updateWeight,
} = require('../../services/api/weightService');

const chartResponse = {
  points: [
    {date: '2026-11-30', week: 13, kg: 70.8, status: 'within'},
    {date: '2026-12-07', week: 14, kg: 73.1, status: 'above'},
  ],
  band: {
    source: 'IOM/National Academies, Weight Gain During Pregnancy (2009)',
    available: true,
    weeks: [
      {week: 0, lower_kg: 70, upper_kg: 70},
      {week: 14, lower_kg: 70.9, upper_kg: 72.5},
      {week: 42, lower_kg: 80.7, upper_kg: 86.5},
    ],
  },
};

const dashboardResponse = {
  first_name: 'Asha',
  week: 14,
  weeks_to_go: 26,
  due_date: '2027-06-07',
  current_kg: 71.2,
  change_since_last_kg: 0.4,
  change_this_week_kg: 0.4,
  expected: {week: 14, lower_kg: 70.9, upper_kg: 72.5},
  entries_today: 2,
  daily_limit_remaining: 0,
  preferred_unit: 'kg',
  rules: {
    daily_limit: 2,
    within_range_message: 'Within the usual range for this week',
    below_range_message: 'Outside the usual range for this week',
    above_range_message: 'Outside the usual range for this week',
    limit_message:
      "You can add 2 weight entries a day. You've reached today's limit.",
    frequency_message: 'Log your weight once a week, at about the same time.',
  },
  latest_entries: [
    {id: 'e1', date: '2026-12-07', kg: 71.2, lb: 157, week: 14, status: 'within'},
  ],
};

// Paths drawn by the weight chart only (screen icons are SVG paths too).
const chartPaths = renderer => {
  const {Path} = require('react-native-svg');
  const WeightChart = require('../../components/health/WeightChart').default;
  return renderer.root.findByType(WeightChart).findAllByType(Path);
};

beforeEach(() => {
  mockUpdateHealthData.mockReset();
  addWeight.mockReset();
  updateWeight.mockReset();
  deleteWeight.mockReset();
  getWeightChart.mockReset();
  getWeightChart.mockResolvedValue({
    points: [],
    band: {source: chartResponse.band.source, available: false, weeks: []},
  });
  getWeightDashboard.mockReset();
  getWeightDashboard.mockResolvedValue({
    ...dashboardResponse,
    week: null,
    weeks_to_go: null,
    current_kg: null,
    change_since_last_kg: null,
    expected: {week: null, lower_kg: null, upper_kg: null},
    entries_today: 0,
    daily_limit_remaining: 2,
    latest_entries: [],
  });
});

const hasText = (renderer, value) =>
  renderer.root
    .findAllByType(Text)
    .some(text => text.props.children === value);

const renderScreen = async (navigation = {goBack: jest.fn()}) => {
  let renderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(
      <ThemeProvider>
        <WeightTrackerScreen navigation={navigation} />
      </ThemeProvider>,
    );
  });
  return renderer;
};

const pressButton = async (renderer, label) => {
  await ReactTestRenderer.act(async () => {
    renderer.root
      .findAll(
        node =>
          node.props.accessibilityRole === 'button' &&
          node.props.onPress &&
          node.findAllByType(Text).some(t => t.props.children === label),
      )[0]
      .props.onPress();
  });
};

const pickWeight = async (renderer, kg) => {
  await ReactTestRenderer.act(async () => {
    renderer.root
      .findByProps({kind: 'weight', accessibilityLabel: 'Current weight'})
      .props.onChange(kg);
  });
};

const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`;
};

test('Add Weight saves with POST /weights and refreshes from the response', async () => {
  const savedDashboard = {
    ...dashboardResponse,
    current_kg: 64.2,
    latest_entries: [
      {id: 'n1', date: todayIso(), kg: 64.2, lb: 141.5, week: 14, status: 'below'},
    ],
  };
  addWeight.mockResolvedValue({entry: savedDashboard.latest_entries[0], dashboard: savedDashboard});
  const renderer = await renderScreen();

  expect(renderer.root.findByType(HealthBottomSheet).props.visible).toBe(false);
  expect(hasText(renderer, 'Pre-pregnancy baseline (optional)')).toBe(true);

  await ReactTestRenderer.act(async () => {
    renderer.root.findByProps({accessibilityLabel: 'Add weight'}).props.onPress();
  });
  expect(renderer.root.findByType(HealthBottomSheet).props.visible).toBe(true);

  await pickWeight(renderer, '64.2');
  await pressButton(renderer, 'Save weight');

  expect(addWeight).toHaveBeenCalledTimes(1);
  const [body, key] = addWeight.mock.calls[0];
  expect(body).toEqual(expect.objectContaining({kg: 64.2, date: todayIso(), note: ''}));
  expect(key).toMatch(/^[0-9a-f-]{36}$/);
  // The dashboard comes from the response; only the chart is reloaded.
  expect(getWeightDashboard).toHaveBeenCalledTimes(1);
  expect(getWeightChart).toHaveBeenCalledTimes(2);
  expect(hasText(renderer, '64.2 kg')).toBe(true);
  expect(mockUpdateHealthData).toHaveBeenCalledWith('weightKg', 64.2);
  expect(mockUpdateHealthData).not.toHaveBeenCalledWith('weightLogs', expect.anything());
  expect(renderer.root.findByType(HealthBottomSheet).props.visible).toBe(false);

  await ReactTestRenderer.act(async () => {
    renderer.unmount();
  });
});

test('the form is checked first, and the daily limit shows the rules message', async () => {
  getWeightDashboard.mockResolvedValue(dashboardResponse);
  addWeight.mockRejectedValue(
    Object.assign(new Error('Daily limit reached.'), {status: 409, code: 'WEIGHT_DAILY_LIMIT'}),
  );
  const renderer = await renderScreen();
  await ReactTestRenderer.act(async () => {
    renderer.root.findByProps({accessibilityLabel: 'Add weight'}).props.onPress();
  });

  await pickWeight(renderer, '20');
  await pressButton(renderer, 'Save weight');
  expect(addWeight).not.toHaveBeenCalled();
  expect(hasText(renderer, 'Enter a weight between 30 and 300 kg.')).toBe(true);

  await pickWeight(renderer, '70');
  await pressButton(renderer, 'Save weight');
  expect(addWeight).toHaveBeenCalledTimes(1);
  expect(hasText(renderer, dashboardResponse.rules.limit_message)).toBe(true);
  // A retry of the same entry reuses its Idempotency-Key.
  await pressButton(renderer, 'Save weight');
  expect(addWeight.mock.calls[1][1]).toBe(addWeight.mock.calls[0][1]);
  expect(renderer.root.findByType(HealthBottomSheet).props.visible).toBe(true);

  await ReactTestRenderer.act(async () => {
    renderer.unmount();
  });
});

test('a latest entry opens edit: PATCH sends only changes, Delete confirms first', async () => {
  getWeightDashboard.mockResolvedValue(dashboardResponse);
  updateWeight.mockResolvedValue({entry: null, dashboard: dashboardResponse});
  deleteWeight.mockResolvedValue({entry: null, dashboard: {...dashboardResponse, latest_entries: []}});
  const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const navigation = {goBack: jest.fn(), navigate: jest.fn()};
  const renderer = await renderScreen(navigation);

  await ReactTestRenderer.act(async () => {
    renderer.root
      .findByProps({accessibilityLabel: 'See all weight entries'})
      .props.onPress();
  });
  expect(navigation.navigate).toHaveBeenCalledWith('WeightHistory', {
    unit: 'kg',
    rules: dashboardResponse.rules,
  });

  await ReactTestRenderer.act(async () => {
    renderer.root
      .findByProps({accessibilityLabel: 'Edit 71.2 kg on 2026-12-07'})
      .props.onPress();
  });
  expect(hasText(renderer, 'Edit weight entry')).toBe(true);
  await pickWeight(renderer, '71.6');
  await pressButton(renderer, 'Update entry');
  expect(updateWeight).toHaveBeenCalledWith('e1', {value: 71.6, unit: 'kg'});

  await ReactTestRenderer.act(async () => {
    renderer.root
      .findByProps({accessibilityLabel: 'Edit 71.2 kg on 2026-12-07'})
      .props.onPress();
  });
  await pressButton(renderer, 'Delete entry');
  expect(deleteWeight).not.toHaveBeenCalled();
  const [, , buttons] = alertSpy.mock.calls[alertSpy.mock.calls.length - 1];
  await ReactTestRenderer.act(async () => {
    await buttons.find(button => button.text === 'Delete').onPress();
  });
  expect(deleteWeight).toHaveBeenCalledWith('e1');
  expect(hasText(renderer, 'Latest entries')).toBe(false);

  alertSpy.mockRestore();
  await ReactTestRenderer.act(async () => {
    renderer.unmount();
  });
});

test('shows GET /weights/dashboard at the top, with messages as given', async () => {
  getWeightDashboard.mockResolvedValue(dashboardResponse);
  let renderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(
      <ThemeProvider>
        <WeightTrackerScreen navigation={{goBack: jest.fn()}} />
      </ThemeProvider>,
    );
  });

  expect(getWeightDashboard).toHaveBeenCalledTimes(1);
  expect(hasText(renderer, 'Hi Asha')).toBe(true);
  expect(hasText(renderer, 'Week 14 · 26 weeks to go')).toBe(true);
  expect(hasText(renderer, '71.2 kg')).toBe(true);
  expect(hasText(renderer, 'Change since last entry: +0.4 kg')).toBe(true);
  expect(hasText(renderer, 'Usual range for week 14: 70.9–72.5 kg')).toBe(true);
  expect(hasText(renderer, 'Within the usual range for this week')).toBe(true);
  expect(hasText(renderer, dashboardResponse.rules.limit_message)).toBe(true);
  expect(hasText(renderer, dashboardResponse.rules.frequency_message)).toBe(
    true,
  );
  expect(hasText(renderer, 'Latest entries')).toBe(true);

  await ReactTestRenderer.act(async () => {
    renderer.unmount();
  });
});

test('week is asked for when no pregnancy is added; failures offer a retry', async () => {
  let renderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(
      <ThemeProvider>
        <WeightTrackerScreen navigation={{goBack: jest.fn()}} />
      </ThemeProvider>,
    );
  });
  expect(hasText(renderer, 'Add your pregnancy details to see your week.')).toBe(
    true,
  );
  expect(hasText(renderer, 'No weight logged yet')).toBe(true);
  expect(hasText(renderer, 'Today: 0 of 2 entries')).toBe(true);
  await ReactTestRenderer.act(async () => {
    renderer.unmount();
  });

  getWeightDashboard.mockRejectedValueOnce(new Error('Network error.'));
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(
      <ThemeProvider>
        <WeightTrackerScreen navigation={{goBack: jest.fn()}} />
      </ThemeProvider>,
    );
  });
  expect(hasText(renderer, 'Network error.')).toBe(true);
  await ReactTestRenderer.act(async () => {
    renderer.root
      .findAll(
        node =>
          node.props.accessibilityRole === 'button' &&
          node.props.onPress &&
          node.findAllByType(Text).some(t => t.props.children === 'Try again'),
      )[0]
      .props.onPress();
  });
  expect(getWeightDashboard).toHaveBeenCalledTimes(3);
  expect(hasText(renderer, 'Hi Asha')).toBe(true);
  await ReactTestRenderer.act(async () => {
    renderer.unmount();
  });
});

test('shows GET /weights/chart: band only when available, tap a point for details', async () => {
  getWeightDashboard.mockResolvedValue(dashboardResponse);
  getWeightChart.mockResolvedValue(chartResponse);
  let renderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(
      <ThemeProvider>
        <WeightTrackerScreen navigation={{goBack: jest.fn()}} />
      </ThemeProvider>,
    );
  });
  expect(getWeightChart).toHaveBeenCalledTimes(1);
  expect(hasText(renderer, 'Weight by week')).toBe(true);

  // Draw the plot (its width comes from layout).
  const plot = renderer.root.findByProps({
    accessibilityLabel: 'Weight chart: 2 entries, latest 73.1 kg in week 14.',
  });
  await ReactTestRenderer.act(async () => {
    plot.props.onLayout({nativeEvent: {layout: {width: 320}}});
  });

  const {Circle} = require('react-native-svg');
  // Band area + entry line.
  expect(chartPaths(renderer)).toHaveLength(2);
  expect(hasText(renderer, 'Usual range')).toBe(true);
  expect(
    hasText(renderer, `Usual range source: ${chartResponse.band.source}`),
  ).toBe(true);

  // The latest point is described first; tapping the first one selects it.
  const allText = () =>
    renderer.root
      .findAllByType(Text)
      .map(t => [].concat(t.props.children).join(''))
      .join('|');
  expect(allText()).toContain('Week 14');
  expect(allText()).toContain('73.1 kg');
  const targets = renderer.root
    .findAllByType(Circle)
    .filter(circle => circle.props.onPress);
  await ReactTestRenderer.act(async () => {
    targets[0].props.onPress();
  });
  expect(allText()).toContain('Week 13');
  expect(allText()).toContain('Within the usual range for this week');

  // Band not available: no band area, the line only.
  await ReactTestRenderer.act(async () => {
    renderer.unmount();
  });
  getWeightChart.mockResolvedValue({
    ...chartResponse,
    band: {...chartResponse.band, available: false},
  });
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(
      <ThemeProvider>
        <WeightTrackerScreen navigation={{goBack: jest.fn()}} />
      </ThemeProvider>,
    );
  });
  await ReactTestRenderer.act(async () => {
    renderer.root
      .findByProps({
        accessibilityLabel:
          'Weight chart: 2 entries, latest 73.1 kg in week 14.',
      })
      .props.onLayout({nativeEvent: {layout: {width: 320}}});
  });
  expect(chartPaths(renderer)).toHaveLength(1);
  expect(hasText(renderer, 'Usual range')).toBe(false);
  await ReactTestRenderer.act(async () => {
    renderer.unmount();
  });
});

test('dark mode keeps health tracker cards and headings readable', async () => {
  AsyncStorage.getItem.mockResolvedValue('dark');
  let renderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(
      <ThemeProvider>
        <WeightTrackerScreen navigation={{goBack: jest.fn()}} />
      </ThemeProvider>,
    );
    await Promise.resolve();
  });

  const heading = renderer.root
    .findAllByType(Text)
    .find(text => text.props.children === 'Weight by week');
  expect(StyleSheet.flatten(heading.props.style).color).toBe('#FFFFFF');
  expect(
    renderer.root.findAllByType(View).some(view => {
      const style = StyleSheet.flatten(view.props.style);
      return style && style.backgroundColor === '#1D203B';
    }),
  ).toBe(true);

  await ReactTestRenderer.act(async () => {
    renderer.unmount();
  });
  AsyncStorage.getItem.mockResolvedValue(null);
});
