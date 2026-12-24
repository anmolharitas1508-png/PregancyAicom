import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import {Text, TextInput} from 'react-native';
import KickSessionSummaryScreen, {
  formatDuration,
} from './KickSessionSummaryScreen';
import {ThemeProvider} from '../../state/ThemeContext';

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(() => Promise.resolve(null)),
    setItem: jest.fn(() => Promise.resolve()),
  },
}));

jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);

jest.mock('../../services/api/apiClient', () => ({apiRequest: jest.fn()}));
const {apiRequest} = require('../../services/api/apiClient');

let mockHealthData;
const mockUpdate = jest.fn((key, updater) => {
  mockHealthData = {
    ...mockHealthData,
    [key]:
      typeof updater === 'function' ? updater(mockHealthData[key]) : updater,
  };
});
jest.mock('../../state/HealthDataContext', () => ({
  useHealthData: () => ({
    healthData: mockHealthData,
    updateHealthData: mockUpdate,
    hydrated: true,
  }),
}));

const allText = renderer =>
  renderer.root
    .findAllByType(Text)
    .map(text => [].concat(text.props.children).join(''));

const session = {
  id: 's1',
  start: '2026-12-08T09:12:00.000000Z',
  end: '2026-12-08T09:13:00.000000Z',
  kicks: 10,
  duration_seconds: 60,
  time_to_goal_seconds: 58,
  context_ids: [],
  note: null,
};

const render = async (params = {}) => {
  const goBack = jest.fn();
  let renderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(
      <ThemeProvider>
        <KickSessionSummaryScreen
          navigation={{goBack}}
          route={{
            params: {
              session,
              goal: 10,
              contextOptions: [
                {id: 'after_meal', label: 'After a meal'},
                {id: 'resting', label: 'Resting'},
              ],
              ...params,
            },
          }}
        />
      </ThemeProvider>,
    );
  });
  return {renderer, goBack};
};

beforeEach(() => {
  mockHealthData = {dailyLogs: {}, dailyTasks: {}};
  mockUpdate.mockClear();
  apiRequest.mockReset();
  apiRequest.mockResolvedValue({});
});

test('formats durations', () => {
  expect(formatDuration(45)).toBe('45 sec');
  expect(formatDuration(60)).toBe('1 min');
  expect(formatDuration(3900)).toBe('1 h 5 min');
  expect(formatDuration(7200)).toBe('2 h');
});

test('shows the saved session numbers', async () => {
  const {renderer} = await render();
  const text = allText(renderer);
  expect(text).toContain('Session saved');
  expect(text).toContain('KICKS');
  expect(text).toContain('10');
  expect(text).toContain('TIME TO 10');
  expect(text).toContain('1 min'); // duration
  expect(text).toContain('58 sec'); // time to 10
  expect(text).toContain('What were you doing? (optional)');
});

test('says when the goal was not reached', async () => {
  const {renderer} = await render({
    session: {...session, kicks: 3, time_to_goal_seconds: null},
  });
  expect(allText(renderer)).toContain('Not reached');
});

test('keeps what you were doing and the note when leaving', async () => {
  const {renderer, goBack} = await render();
  await ReactTestRenderer.act(async () => {
    renderer.root
      .findAll(
        node =>
          node.props.accessibilityRole === 'checkbox' &&
          node.findAllByType(Text).some(t => t.props.children === 'Resting'),
      )[0]
      .props.onPress();
    renderer.root
      .findByType(TextInput)
      .props.onChangeText('  Felt lots after lunch  ');
  });
  await ReactTestRenderer.act(async () => {
    renderer.root
      .findAll(
        node =>
          node.props.onPress &&
          node.findAllByType(Text).some(t => t.props.children === 'Done'),
      )[0]
      .props.onPress();
  });
  expect(goBack).toHaveBeenCalled();
  expect(mockUpdate).not.toHaveBeenCalled(); // saved when the screen goes away
  await ReactTestRenderer.act(async () => renderer.unmount());
  expect(mockHealthData.dailyTasks).toEqual({
    kickContexts: {s1: ['resting']},
    kickNotes: {s1: 'Felt lots after lunch'},
  });
  expect(apiRequest).toHaveBeenCalledWith(
    '/kicks/sessions/s1',
    expect.objectContaining({
      method: 'PATCH',
      body: {context_ids: ['resting'], note: 'Felt lots after lunch'},
    }),
  );
});

test('saves nothing when nothing was chosen', async () => {
  const {renderer} = await render();
  await ReactTestRenderer.act(async () => renderer.unmount());
  expect(mockUpdate).not.toHaveBeenCalled();
  expect(apiRequest).not.toHaveBeenCalled();
});
