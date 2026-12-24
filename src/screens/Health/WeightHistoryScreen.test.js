
import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import {ScrollView, Text} from 'react-native';
import WeightHistoryScreen from './WeightHistoryScreen';
import {ThemeProvider} from '../../state/ThemeContext';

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

jest.mock('../../state/HealthDataContext', () => ({
  useHealthData: () => ({
    healthData: {},
    updateHealthData: jest.fn(),
    hydrated: true,
  }),
}));

jest.mock('../../services/api/weightService', () => ({
  ...jest.requireActual('../../services/api/weightService'),
  listWeights: jest.fn(),
  updateWeight: jest.fn(),
  deleteWeight: jest.fn(),
}));
const {listWeights, updateWeight} = require('../../services/api/weightService');

const entry = (id, kg, extra = {}) => ({
  id,
  date: '2026-12-07',
  kg,
  lb: Math.round(kg * 22.0462) / 10,
  week: 14,
  note: null,
  status: 'within',
  created_at: '2026-12-07T09:00:00Z',
  updated_at: '2026-12-07T09:00:00Z',
  ...extra,
});

const rules = {
  within_range_message: 'Within the usual range for this week',
  below_range_message: 'Outside the usual range for this week',
  above_range_message: 'Outside the usual range for this week',
  limit_message: 'Limit reached.',
};

const allText = renderer =>
  renderer.root
    .findAllByType(Text)
    .map(text => [].concat(text.props.children).join(''));

const pressText = async (renderer, label) => {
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

const pressLabel = async (renderer, label) => {
  await ReactTestRenderer.act(async () => {
    renderer.root
      .findAll(
        node => node.props.accessibilityLabel === label && node.props.onPress,
      )[0]
      .props.onPress();
  });
};

const scrollToEnd = async renderer => {
  await ReactTestRenderer.act(async () => {
    renderer.root.findByType(ScrollView).props.onScroll({
      nativeEvent: {
        layoutMeasurement: {height: 800},
        contentOffset: {y: 1000},
        contentSize: {height: 1800},
      },
    });
  });
};

const renderScreen = async (params = {unit: 'kg', rules}) => {
  let renderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(
      <ThemeProvider>
        <WeightHistoryScreen
          navigation={{goBack: jest.fn()}}
          route={{params}}
        />
      </ThemeProvider>,
    );
  });
  return renderer;
};

beforeEach(() => {
  listWeights.mockReset();
  updateWeight.mockReset();
});

test('lists the first page with the total, newest first by default', async () => {
  listWeights.mockResolvedValue({
    items: [entry('a', 71.2, {note: 'After breakfast'}), entry('b', 70.8, {status: 'below'})],
    next_cursor: null,
    total: 2,
  });
  const renderer = await renderScreen();

  expect(listWeights).toHaveBeenCalledWith({
    sort: 'newest',
    trimester: null,
    status: null,
  });
  const text = allText(renderer);
  expect(text).toContain('2 entries');
  expect(text).toContain('71.2 kg');
  expect(text).toContain('After breakfast');
  expect(text).toContain('Within the usual range for this week');
  expect(text).toContain('Outside the usual range for this week');
  // Last page: no "Load more".
  expect(text).not.toContain('Load more');
});

test('sort and filters reload from the first page', async () => {
  listWeights.mockResolvedValue({items: [], next_cursor: null, total: 0});
  const renderer = await renderScreen();

  // The header menu holds the sort choices and opens the filter sheet.
  await pressLabel(renderer, 'Sort and filter');
  await pressText(renderer, 'Heaviest first');
  expect(listWeights).toHaveBeenLastCalledWith({
    sort: 'heaviest',
    trimester: null,
    status: null,
  });
  await pressLabel(renderer, 'Sort and filter');
  await pressText(renderer, 'Filter…');
  // The sheet opens after the menu has closed.
  await ReactTestRenderer.act(
    () => new Promise(resolve => setTimeout(resolve, 350)),
  );
  await pressText(renderer, 'Trimester 2 · W14–27');
  await pressText(renderer, 'Above range');
  // Nothing reloads until the filters are applied.
  expect(listWeights).toHaveBeenCalledTimes(2);
  await pressLabel(renderer, 'Apply filters');
  expect(listWeights).toHaveBeenLastCalledWith({
    sort: 'heaviest',
    trimester: 2,
    status: 'above',
  });
  expect(allText(renderer)).toContain('No weight entries match these filters.');

  await pressLabel(renderer, 'Remove filter Above range');
  await pressLabel(renderer, 'Remove filter Trimester 2');
  expect(listWeights).toHaveBeenLastCalledWith({
    sort: 'heaviest',
    trimester: null,
    status: null,
  });
});

test('scrolling near the end loads the next page with the cursor', async () => {
  listWeights
    .mockResolvedValueOnce({
      items: [entry('a', 71.2)],
      next_cursor: 'page-2',
      total: 2,
    })
    .mockResolvedValueOnce({
      items: [entry('b', 70.1)],
      next_cursor: null,
      total: 2,
    });
  const renderer = await renderScreen();
  expect(allText(renderer)).toContain('Load more');

  await scrollToEnd(renderer);
  expect(listWeights).toHaveBeenLastCalledWith({
    sort: 'newest',
    trimester: null,
    status: null,
    cursor: 'page-2',
  });
  expect(allText(renderer)).toContain('70.1 kg');
  expect(allText(renderer)).not.toContain('Load more');

  // No more pages: scrolling again does not ask for one.
  await scrollToEnd(renderer);
  expect(listWeights).toHaveBeenCalledTimes(2);
});

test('a failed next page is retried only with "Load more"', async () => {
  listWeights
    .mockResolvedValueOnce({items: [entry('a', 71.2)], next_cursor: 'p2', total: 2})
    .mockRejectedValueOnce(new Error('Network error.'))
    .mockResolvedValueOnce({items: [entry('b', 70.1)], next_cursor: null, total: 2});
  const renderer = await renderScreen();

  await scrollToEnd(renderer);
  expect(allText(renderer)).toContain('Network error.');
  await scrollToEnd(renderer);
  expect(listWeights).toHaveBeenCalledTimes(2);

  await pressText(renderer, 'Load more');
  expect(listWeights).toHaveBeenCalledTimes(3);
  expect(allText(renderer)).toContain('70.1 kg');
});

test('lb users see the backend lb value; editing an entry reloads the list', async () => {
  listWeights.mockResolvedValue({
    items: [entry('a', 71.2)],
    next_cursor: null,
    total: 1,
  });
  updateWeight.mockResolvedValue({entry: entry('a', 72), dashboard: {}});
  listWeights.mockResolvedValue({
    items: [entry('a', 71.2, {lb: 157})],
    next_cursor: null,
    total: 1,
  });
  const renderer = await renderScreen({unit: 'lb', rules});
  expect(allText(renderer)).toContain('157 lb');

  await ReactTestRenderer.act(async () => {
    renderer.root
      .findByProps({accessibilityLabel: 'Edit 157 lb on 2026-12-07'})
      .props.onPress();
  });
  await ReactTestRenderer.act(async () => {
    renderer.root
      .findByProps({kind: 'weight', accessibilityLabel: 'Current weight'})
      .props.onChange('72');
  });
  await pressText(renderer, 'Update entry');
  expect(updateWeight).toHaveBeenCalledWith('a', {value: 72, unit: 'kg'});
  expect(listWeights).toHaveBeenCalledTimes(2);
});

test('swipe actions: the bin asks first, then deletes and reloads', async () => {
  const {Alert} = require('react-native');
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const {deleteWeight} = require('../../services/api/weightService');
  deleteWeight.mockResolvedValue({dashboard: {}});
  listWeights.mockResolvedValue({
    items: [entry('a', 71.2)],
    next_cursor: null,
    total: 1,
  });
  const renderer = await renderScreen();

  await pressLabel(renderer, 'Delete 71.2 kg on 2026-12-07');
  expect(deleteWeight).not.toHaveBeenCalled();
  const [, , buttons] = alert.mock.calls[0];
  await ReactTestRenderer.act(async () => {
    await buttons.find(button => button.text === 'Delete').onPress();
  });
  expect(deleteWeight).toHaveBeenCalledWith('a');
  expect(listWeights).toHaveBeenCalledTimes(2);
  alert.mockRestore();
});
