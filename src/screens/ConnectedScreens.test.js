import React from 'react';
import ReactTestRenderer, {act} from 'react-test-renderer';
import {Alert, Image, Switch, Text, TextInput} from 'react-native';
import PartnerScreen from './PartnerScreen';
import KegelHistoryScreen from './Health/KegelHistoryScreen';
import KickInsightsScreen from './Health/KickInsightsScreen';
import UploadedFilesScreen from './Medical/UploadedFilesScreen';
import {ThemeProvider} from '../state/ThemeContext';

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
jest.mock('../services/api/apiClient', () => ({
  API_BASE_URL: 'https://api.test',
  ApiError: class ApiError extends Error {},
  apiRequest: jest.fn(),
  devBypassHeaders: () => ({}),
}));
jest.mock('../services/firebaseToken', () => ({
  getFirebaseToken: jest.fn(async () => 'token'),
}));
jest.mock('../state/HealthDataContext', () => ({
  useHealthData: () => ({
    healthData: {kegelExerciseSessions: []},
    updateHealthData: jest.fn(),
  }),
}));
const {apiRequest} = require('../services/api/apiClient');

let routes;
let alert;
let renderer;

const calls = () =>
  apiRequest.mock.calls.map(
    ([path, options]) => `${options?.method || 'GET'} ${path}`,
  );
const allText = () =>
  renderer.root
    .findAllByType(Text)
    .map(node => [].concat(node.props.children).join(''));
const render = async Screen => {
  await act(async () => {
    renderer = ReactTestRenderer.create(
      <ThemeProvider>
        <Screen navigation={{goBack: jest.fn(), navigate: jest.fn()}} />
      </ThemeProvider>,
    );
  });
};
const press = async label => {
  const button = renderer.root.findAll(
    node =>
      node.props.onPress &&
      (node.props.accessibilityLabel === label ||
        node.findAllByType(Text).some(text => text.props.children === label)),
  );
  await act(async () => button[button.length - 1].props.onPress());
};
const confirmAlert = () =>
  act(async () => alert.mock.calls[0][2][1].onPress());

beforeEach(() => {
  routes = {};
  apiRequest.mockReset();
  apiRequest.mockImplementation(async (path, options) => {
    const answer = routes[`${options?.method || 'GET'} ${path}`];
    if (answer instanceof Error || answer === undefined) {
      throw answer || new Error(`No answer for ${path}`);
    }
    return answer;
  });
  alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
});
afterEach(() => {
  act(() => renderer.unmount());
  alert.mockRestore();
  jest.useRealTimers();
});

const partner = (state, extra = {}) => ({
  state,
  invite: null,
  partner: null,
  linked_user: null,
  connected_since: null,
  shared: [],
  sharing: [{id: 'kicks', title: 'Kicks', detail: null, shared: true}],
  ...extra,
});
const invited = partner('invited', {
  invite: {
    id: 'i',
    code: 'K7QM4XPA',
    qr_payload: 'x',
    expires_at: '2026-12-25T10:00:00.000000Z',
  },
});

describe('PartnerScreen', () => {
  test('invites with the chosen switches, then notices the partner joining', async () => {
    jest.useFakeTimers();
    routes['GET /partner'] = partner('none');
    routes['POST /partner/invite'] = invited;
    await render(PartnerScreen);
    await act(async () =>
      renderer.root.findByType(Switch).props.onValueChange(false),
    );
    await press('Invite partner');
    expect(
      apiRequest.mock.calls.find(([path]) => path === '/partner/invite')[1].body,
    ).toEqual({sharing: {kicks: false}});
    expect(allText()).toContain('K7QM4XPA');

    routes['GET /partner'] = partner('connected', {
      partner: {id: 'p', name: 'Ravi', connected_since: '2026-12-24T10:00:00Z'},
    });
    await act(async () => jest.advanceTimersByTime(5000));
    expect(allText()).toContain('Ravi');

    // Connected: polling stops.
    const count = apiRequest.mock.calls.length;
    await act(async () => jest.advanceTimersByTime(20000));
    expect(apiRequest).toHaveBeenCalledTimes(count);

    routes['DELETE /partner'] = partner('none');
    await press('Remove partner');
    expect(calls()).not.toContain('DELETE /partner');
    await confirmAlert();
    expect(allText()).toContain('Invite partner');
  });

  test('previews a code before joining and shows server errors', async () => {
    routes['GET /partner'] = partner('none');
    routes['POST /partner/preview'] = Object.assign(new Error('Wrong code.'), {
      status: 404,
    });
    await render(PartnerScreen);
    await act(async () =>
      renderer.root.findByType(TextInput).props.onChangeText('ABC'),
    );
    await press('Check code');
    expect(allText()).toContain('Wrong code.');

    routes['POST /partner/preview'] = {inviter_name: 'Asha', shared: ['Weight']};
    await press('Check code');
    expect(allText()).toContain('• Weight');

    routes['POST /partner/join'] = partner('joined', {
      linked_user: {id: 'u', name: 'Asha'},
      shared: ['Weight'],
      sharing: [],
    });
    await press('Join');
    expect(allText()).toContain('Linked with Asha');
  });
});

test('KegelHistoryScreen lists the month and deletes a set', async () => {
  const month = new Date();
  const key = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`;
  const path = `GET /kegels/history?month=${key}`;
  const base = {month: key, current_streak: 1, longest_streak: 5};
  routes[path] = {
    ...base,
    sets: [
      {
        id: 's1',
        kind: 'quick',
        start: '2026-12-08T09:00:00.000000Z',
        end: '2026-12-08T09:01:00.000000Z',
        repetitions: 5,
      },
    ],
  };
  await render(KegelHistoryScreen);
  expect(allText()).toContain('Quick set · 5 repetitions · 01:00');
  expect(allText()).toContain('Current streak 1 day · Longest 5 days');

  await press('Delete session');
  routes['DELETE /kegels/sets/s1'] = {set: null};
  routes[path] = {...base, sets: []};
  await confirmAlert();
  expect(calls()).toContain('DELETE /kegels/sets/s1');
  expect(allText()).toContain('No sessions this month');
});

test('KickInsightsScreen still shows today when best time fails', async () => {
  routes['GET /kicks/today'] = {
    sessions: [{id: 'a'}],
    total_kicks: 12,
    total_seconds: 90,
    average_time_to_goal_seconds: null,
    week: [{date: '2020-01-01', sessions: 1, kicks: 12}],
  };
  await render(KickInsightsScreen);
  expect(allText()).toContain('12');
  expect(allText()).toContain('12 movements · 1 session');
  expect(allText()).toContain("Couldn't load all of your kick insights.");
});

test('UploadedFilesScreen opens an image with the token and deletes it', async () => {
  const file = {
    id: 'm1',
    category: 'ultrasound_scan',
    content_type: 'image/png',
    original_filename: 'scan.png',
    size_bytes: 2048,
    created_at: '2026-12-08T09:00:00.000000Z',
  };
  routes['GET /media?limit=20&offset=0'] = {items: [file], total: 1};
  routes['GET /media/m1'] = file;
  routes['DELETE /media/m1'] = null;
  await render(UploadedFilesScreen);
  expect(allText()).toContain('scan.png');

  await press('Open scan.png');
  expect(renderer.root.findByType(Image).props.source).toEqual({
    uri: 'https://api.test/media/m1/file',
    headers: {Authorization: 'Bearer token'},
  });

  await press('Delete file');
  expect(calls()).not.toContain('DELETE /media/m1');
  routes['GET /media?limit=20&offset=0'] = {items: [], total: 0};
  await confirmAlert();
  expect(calls()).toContain('DELETE /media/m1');
  expect(allText()).toContain('No files here');
});
