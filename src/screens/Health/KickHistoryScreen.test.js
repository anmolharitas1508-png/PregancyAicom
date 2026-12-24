import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import {Text} from 'react-native';
import KickHistoryScreen from './KickHistoryScreen';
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

let mockHealthData = {dailyLogs: {}, dailyTasks: {}};
jest.mock('../../state/HealthDataContext', () => ({
  useHealthData: () => ({
    healthData: mockHealthData,
    updateHealthData: jest.fn(),
    hydrated: true,
  }),
}));

jest.mock('../../services/api/apiClient', () => ({apiRequest: jest.fn()}));
const {apiRequest} = require('../../services/api/apiClient');

const session = (id, kicks, contextIds = []) => ({
  id,
  start: '2026-12-08T09:00:00+05:30',
  end: '2026-12-08T09:20:00+05:30',
  kicks,
  duration_seconds: 1200,
  time_to_goal_seconds: null,
  context_ids: contextIds,
  note: null,
});

const allText = renderer =>
  renderer.root
    .findAllByType(Text)
    .map(text => [].concat(text.props.children).join(''));

const render = async () => {
  let renderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(
      <ThemeProvider>
        <KickHistoryScreen
          navigation={{goBack: jest.fn()}}
          route={{
            params: {
              goal: 10,
              contextOptions: [{id: 'walking', label: 'Walking'}],
            },
          }}
        />
      </ThemeProvider>,
    );
  });
  return renderer;
};

beforeEach(() => {
  apiRequest.mockReset();
  mockHealthData = {
    dailyLogs: {},
    dailyTasks: {kickContexts: {b: ['walking']}},
  };
});

test('shows the first page and total, then loads the next page by cursor', async () => {
  apiRequest
    .mockResolvedValueOnce({
      items: [session('a', 12, ['walking'])],
      next_cursor: 'page-2',
      total: 2,
    })
    .mockResolvedValueOnce({
      items: [session('b', 7)],
      next_cursor: null,
      total: 2,
    });
  const renderer = await render();
  expect(apiRequest).toHaveBeenCalledWith('/kicks/sessions?limit=20', {
    private: true,
  });
  expect(allText(renderer)).toContain('2 sessions this pregnancy');
  expect(allText(renderer)).toContain('12 movements');
  expect(allText(renderer)).toContain('Walking');

  await ReactTestRenderer.act(async () => {
    renderer.root
      .findAll(
        node =>
          node.props.onPress &&
          node.findAllByType(Text).some(t => t.props.children === 'Load more'),
      )[0]
      .props.onPress();
  });
  expect(apiRequest).toHaveBeenLastCalledWith(
    '/kicks/sessions?limit=20&cursor=page-2',
    {private: true},
  );
  const text = allText(renderer);
  expect(text).toContain('7 movements');
  expect(text.filter(line => line === 'Walking')).toHaveLength(2); // b from phone
  expect(text).toContain("That's every session.");
});

test('shows an empty state with no sessions', async () => {
  apiRequest.mockResolvedValue({items: [], next_cursor: null, total: 0});
  const renderer = await render();
  expect(allText(renderer)).toContain('No sessions yet');
  expect(allText(renderer)).toContain('0 sessions this pregnancy');
});

test('a failed load can be retried', async () => {
  apiRequest
    .mockRejectedValueOnce(new Error('Network error.'))
    .mockResolvedValueOnce({
      items: [session('a', 3)],
      next_cursor: null,
      total: 1,
    });
  const renderer = await render();
  expect(allText(renderer)).toContain('Network error.');
  await ReactTestRenderer.act(async () => {
    renderer.root
      .findAll(
        node =>
          node.props.onPress &&
          node.findAllByType(Text).some(t => t.props.children === 'Try again'),
      )[0]
      .props.onPress();
  });
  expect(allText(renderer)).toContain('3 movements');
});

test('reads the real server response (microsecond times, last page)', async () => {
  apiRequest.mockResolvedValue({
    items: [
      {
        id: '2cdbd94c-28fe-446a-a810-002a130e6163',
        start: '2026-12-08T09:22:11.400000Z',
        end: '2026-12-08T09:32:11.400000Z',
        kicks: 1,
        duration_seconds: 600,
        time_to_goal_seconds: null,
        context_ids: [],
        note: null,
      },
    ],
    next_cursor: null,
    total: 1,
  });
  const renderer = await render();
  const text = allText(renderer);
  expect(text).toContain('1 session this pregnancy');
  expect(text).toContain('1 movement');
  expect(text).toContain('10:00');
  expect(text.some(line => / · /.test(line))).toBe(true); // date · time row
  expect(text).not.toContain('10 movements in');
  expect(text).toContain("That's every session.");
});
