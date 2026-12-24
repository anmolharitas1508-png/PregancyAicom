import React from 'react';
import ReactTestRenderer, {act} from 'react-test-renderer';
import {Image, Text} from 'react-native';
import KegelExerciseScreen from './KegelExerciseScreen';
const mockNavigate = jest.fn();

jest.mock('../../services/api/apiClient', () => ({apiRequest: jest.fn()}));
const {apiRequest} = require('../../services/api/apiClient');

jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);

let mockHealthData;
const mockUpdateHealthData = jest.fn();

jest.mock('../../state/ThemeContext', () => ({
  useAppTheme: () => ({
    colors: {
      surface: '#FFFFFF',
      palePink: '#FCEAF2',
      pink: '#D85A7F',
      border: '#DDDDDD',
      ink: '#111111',
      muted: '#777777',
    },
  }),
}));

jest.mock('../../components/health/HealthTrackerLayout', () => {
  const ReactModule = require('react');
  const {View} = require('react-native');
  return ({children}) => <View>{children}</View>;
});

jest.mock('../../state/HealthDataContext', () => ({
  useHealthData: () => ({
    healthData: mockHealthData,
    updateHealthData: mockUpdateHealthData,
  }),
}));

const allText = renderer =>
  renderer.root
    .findAllByType(Text)
    .map(node => [].concat(node.props.children).join(''));

const press = async (renderer, predicate) => {
  const button = renderer.root.findAll(
    node => node.props.onPress && predicate(node),
  )[0];
  await act(async () => button.props.onPress());
};

const hasButton = label => node =>
  node.findAllByType(Text).some(text => text.props.children === label);

const render = async () => {
  let renderer;
  await act(async () => {
    renderer = ReactTestRenderer.create(
      <KegelExerciseScreen
        navigation={{goBack: jest.fn(), navigate: mockNavigate}}
      />,
    );
  });
  return renderer;
};

beforeEach(() => {
  mockHealthData = {kegelExerciseSessions: []};
  mockNavigate.mockClear();
  mockUpdateHealthData.mockClear();
  apiRequest.mockReset();
  apiRequest.mockRejectedValue({status: 0, message: 'Network error.'});
});

test('Kegel guide shows practice steps and safety advice', async () => {
  const renderer = await render();
  const text = allText(renderer).join(' ');

  expect(text).toContain('Get comfortable');
  expect(text).toContain('Gently engage');
  expect(text).toContain('Release fully');
  expect(text).toContain('Stop if you feel pain or discomfort');
  const imageSources = renderer.root
    .findAllByType(Image)
    .map(image => image.props.source);
  expect(imageSources).toContain(
    require('../../assets/images/health/kegel-quick-set.png'),
  );
  expect(imageSources).toContain(
    require('../../assets/images/health/kegel-how-to.png'),
  );
  expect(imageSources).toContain(
    require('../../assets/images/health/kegel-reminder.png'),
  );
  expect(imageSources).toContain(
    require('../../assets/images/health/kegel-streak.png'),
  );
});

test('Start Session opens the guided ten-repetition session', async () => {
  const renderer = await render();
  await press(renderer, hasButton('Start Session'));

  expect(mockNavigate).toHaveBeenCalledWith('KegelSession', {
    kind: 'full',
    targetRepetitions: 10,
    holdSeconds: 3,
    restSeconds: 3,
  });
  act(() => renderer.unmount());
});

test('Quick set opens a shorter five-repetition session', async () => {
  const renderer = await render();
  await press(
    renderer,
    node => node.props.accessibilityLabel === 'Quick set. 5 reps, about a minute',
  );

  expect(mockNavigate).toHaveBeenCalledWith('KegelSession', {
    kind: 'quick',
    targetRepetitions: 5,
    holdSeconds: 3,
    restSeconds: 3,
  });
  act(() => renderer.unmount());
});

test('shows the plan and progress from GET /kegels/dashboard', async () => {
  apiRequest.mockResolvedValue({
    streak_days: 4,
    today_sessions: 1,
    week: Array.from({length: 7}, (_, index) => ({
      date: `2026-12-2${index}`,
      sessions: index < 3 ? 2 : 0,
    })),
    trimester: 2,
    pregnancy_week: 20,
    message: 'Server message',
    intensity: {
      level: 'Gentle',
      hold_seconds: 5,
      rest_seconds: 4,
      repetitions: 8,
      sets_per_day: 2,
      note: null,
    },
    quick_set_repetitions: 6,
    daily_target: 2,
    tips: [{symbol: 'heart', title: 'Server tip', text: 'Tip text'}],
    info: {title: 'About', sections: [], source: 'Source'},
  });
  const renderer = await render();
  const text = allText(renderer);
  [
    '4 days',
    '6 of 14',
    'Trimester 2',
    'Week 20',
    'Server message',
    'Gentle',
    '5s',
    'Server tip',
    'Target 2 a day',
  ].forEach(expected => expect(text).toContain(expected));

  await press(renderer, hasButton('Start Session'));
  expect(mockNavigate).toHaveBeenCalledWith('KegelSession', {
    kind: 'full',
    targetRepetitions: 8,
    holdSeconds: 5,
    restSeconds: 4,
  });
  act(() => renderer.unmount());
});

test('sends sets kept on the phone and then forgets them', async () => {
  const unsaved = {
    id: 'a',
    endedAt: 1,
    durationSeconds: 60,
    repetitions: 10,
    payload: {kind: 'full'},
    idempotencyKey: 'key-a',
  };
  mockHealthData = {kegelExerciseSessions: [unsaved]};
  apiRequest.mockImplementation(async path => {
    if (path === '/kegels/sets') {
      return {};
    }
    throw new Error('offline');
  });
  const renderer = await render();
  expect(apiRequest).toHaveBeenCalledWith(
    '/kegels/sets',
    expect.objectContaining({
      method: 'POST',
      headers: {'Idempotency-Key': 'key-a'},
    }),
  );
  const [key, updater] = mockUpdateHealthData.mock.calls[0];
  expect(key).toBe('kegelExerciseSessions');
  expect(updater([unsaved, {id: 'b'}])).toEqual([{id: 'b'}]);
  act(() => renderer.unmount());
});
