import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import {Text} from 'react-native';
import KickCounterScreen, {formatTimer} from './KickCounterScreen';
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

jest.mock('../../services/api/apiClient', () => ({apiRequest: jest.fn()}));
const {apiRequest} = require('../../services/api/apiClient');

const dashboardResponse = (overrides = {}) => ({
  current_week: 30,
  unlock_week: 28,
  locked: false,
  insight: null,
  today: {
    sessions: 1,
    kicks: 10,
    total_seconds: 900,
    last_session_end: '2026-12-08T08:15:00Z',
  },
  recent_sessions: [
    {
      id: 'abc',
      start: '2026-12-08T08:00:00Z',
      end: '2026-12-08T08:15:00Z',
      kicks: 10,
      duration_seconds: 900,
      time_to_goal_seconds: 900,
      context_ids: ['after_meal'],
      note: null,
    },
  ],
  session_goal: 10,
  session_window_minutes: 120,
  context_options: [
    {id: 'resting', label: 'Resting'},
    {id: 'after_meal', label: 'After a meal'},
  ],
  guide: {
    title: 'About kick counts',
    items: [
      {symbol: 'clock', title: 'How to count', text: 'Time 10 movements.'},
    ],
    source: 'ACOG',
  },
  encouragement: 'Every kick counts.',
  ...overrides,
});

const alertSpy = jest
  .spyOn(require('react-native').Alert, 'alert')
  .mockImplementation(() => {});
// Presses a button of the last alert shown.
const pressAlert = async text => {
  const buttons = alertSpy.mock.calls[alertSpy.mock.calls.length - 1][2];
  await ReactTestRenderer.act(async () => {
    buttons.find(button => button.text === text).onPress();
  });
};

const allText = renderer =>
  renderer.root
    .findAllByType(Text)
    .map(text => [].concat(text.props.children).join(''));

const press = async (renderer, predicate) => {
  await ReactTestRenderer.act(async () => {
    renderer.root
      .findAll(node => node.props.onPress && predicate(node))[0]
      .props.onPress();
  });
};

beforeEach(() => {
  mockHealthData = {dailyLogs: {}, dailyTasks: {}};
  mockUpdate.mockClear();
  apiRequest.mockReset();
});

test('formats the session timer', () => {
  expect(formatTimer(0)).toBe('00:00');
  expect(formatTimer(605)).toBe('10:05');
});

const navigate = jest.fn();

const render = async () => {
  navigate.mockClear();
  let renderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(
      <ThemeProvider>
        <KickCounterScreen navigation={{goBack: jest.fn(), navigate}} />
      </ThemeProvider>,
    );
  });
  return renderer;
};

const hasButton = label => node =>
  node.findAllByType(Text).some(t => t.props.children === label);

test('shows the dashboard: totals, sessions, guide and encouragement', async () => {
  apiRequest.mockResolvedValue(dashboardResponse());
  const renderer = await render();
  const text = allText(renderer);
  expect(apiRequest).toHaveBeenCalledWith('/kicks/dashboard', {private: true});
  expect(text).toContain('10');
  expect(text).toContain('1 session · 15:00');
  expect(text).toContain('Every kick counts.');
  expect(text).toContain('After a meal');
  expect(text).toContain('About kick counts');
  expect(text).toContain('Source: ACOG');
  expect(text.some(line => line.startsWith('Last session ended '))).toBe(true);
});

test('locked before the unlock week, with guide and insight hidden when null', async () => {
  apiRequest.mockResolvedValue(
    dashboardResponse({
      current_week: null,
      locked: true,
      guide: null,
      insight: null,
      recent_sessions: [],
      today: {sessions: 0, kicks: 0, total_seconds: 0, last_session_end: null},
    }),
  );
  const renderer = await render();
  const text = allText(renderer);
  expect(text).toContain('Add your pregnancy to unlock (from week 28)');
  expect(text).not.toContain('About kick counts');
  expect(text).not.toContain('This counter is a record for you');
  expect(
    renderer.root.findAll(n => n.props.accessibilityLabel === 'Baby moved'),
  ).toHaveLength(0);
});

const savedSession = {
  id: 'new-session',
  start: '2026-12-08T09:00:00+05:30',
  end: '2026-12-08T09:01:00+05:30',
  kicks: 2,
  duration_seconds: 60,
  time_to_goal_seconds: null,
  context_ids: [],
  note: null,
};

test('ending a session asks first, posts it, then opens the summary', async () => {
  apiRequest.mockImplementation(path =>
    Promise.resolve(
      path === '/kicks/sessions'
        ? savedSession
        : dashboardResponse({recent_sessions: []}),
    ),
  );
  const renderer = await render();

  const babyMoved = node => node.props.accessibilityLabel === 'Baby moved';
  await press(renderer, babyMoved);
  await press(renderer, babyMoved);
  expect(allText(renderer)).toContain('2 of 10 movements');

  await press(renderer, hasButton('End session'));
  expect(apiRequest).not.toHaveBeenCalledWith(
    '/kicks/sessions',
    expect.anything(),
  );
  await pressAlert('End session');

  const call = apiRequest.mock.calls.find(
    ([path]) => path === '/kicks/sessions',
  );
  expect(call[1].method).toBe('POST');
  expect(call[1].private).toBe(true);
  expect(call[1].headers['Idempotency-Key']).toMatch(/^[0-9a-f-]{36}$/);
  expect(call[1].body.kick_times).toHaveLength(2);
  [call[1].body.start, call[1].body.end, ...call[1].body.kick_times].forEach(
    time =>
      expect(time).toMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d[+-]\d\d:\d\d$/),
  );

  expect(navigate).toHaveBeenCalledWith('KickSessionSummary', {
    session: savedSession,
    goal: 10,
    contextOptions: dashboardResponse().context_options,
  });
});

test('a failed save keeps the session and retries with the same key', async () => {
  let fail = true;
  apiRequest.mockImplementation(path => {
    if (path === '/kicks/sessions') {
      return fail
        ? Promise.reject(new Error('Network error.'))
        : Promise.resolve(savedSession);
    }
    return Promise.resolve(dashboardResponse({recent_sessions: []}));
  });
  const renderer = await render();
  await press(renderer, node => node.props.accessibilityLabel === 'Baby moved');
  await press(renderer, hasButton('End session'));
  await pressAlert('End session');
  expect(allText(renderer)).toContain('Session not saved');

  fail = false;
  await press(renderer, hasButton('Try again'));
  const keys = apiRequest.mock.calls
    .filter(([path]) => path === '/kicks/sessions')
    .map(([, options]) => options.headers['Idempotency-Key']);
  expect(keys).toHaveLength(2);
  expect(keys[0]).toBe(keys[1]);
  expect(navigate).toHaveBeenCalledWith(
    'KickSessionSummary',
    expect.objectContaining({session: savedSession}),
  );
});

test('still counts when the dashboard fails to load', async () => {
  apiRequest.mockRejectedValue(new Error('Network error.'));
  const renderer = await render();
  expect(allText(renderer).join(' ')).toContain(
    "Couldn't load your kick counter",
  );
  expect(
    renderer.root.findAll(n => n.props.accessibilityLabel === 'Baby moved')
      .length,
  ).toBeGreaterThan(0);
});
