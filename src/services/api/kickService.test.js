import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import {Text} from 'react-native';
import {
  contextLabelsOf,
  getKickDashboard,
  getKickSessions,
  parseServerTime,
  isKickCounterLocked,
  lockedMessageOf,
  saveKickSession,
  toOffsetISO,
  useKickDashboard,
} from './kickService';
import {apiRequest} from './apiClient';

jest.mock('./apiClient', () => ({apiRequest: jest.fn()}));

test('getKickDashboard calls GET /kicks/dashboard', async () => {
  apiRequest.mockResolvedValue({current_week: 14});
  await expect(getKickDashboard()).resolves.toEqual({current_week: 14});
  expect(apiRequest).toHaveBeenCalledWith('/kicks/dashboard', {private: true});
});

test('locked until current_week reaches unlock_week', () => {
  expect(isKickCounterLocked(null)).toBe(false);
  expect(
    isKickCounterLocked({current_week: 14, unlock_week: 28, locked: true}),
  ).toBe(true);
  expect(
    isKickCounterLocked({current_week: null, unlock_week: 28, locked: true}),
  ).toBe(true);
  expect(
    isKickCounterLocked({current_week: 28, unlock_week: 28, locked: false}),
  ).toBe(false);
  expect(
    isKickCounterLocked({current_week: 28, unlock_week: 28, locked: true}),
  ).toBe(false);
  expect(
    isKickCounterLocked({current_week: 27, unlock_week: 28, locked: false}),
  ).toBe(true);
  expect(lockedMessageOf({current_week: 14, unlock_week: 28})).toBe(
    "Unlocks at week 28 · you're in week 14",
  );
  expect(lockedMessageOf({current_week: null, unlock_week: 28})).toBe(
    'Add your pregnancy to unlock (from week 28)',
  );
});

test('context ids become their labels', () => {
  const options = [
    {id: 'resting', label: 'Resting'},
    {id: 'after_meal', label: 'After a meal'},
  ];
  expect(
    contextLabelsOf(['after_meal', 'unknown', 'resting'], options),
  ).toEqual(['After a meal', 'Resting']);
});

test('toOffsetISO writes local time with its offset', () => {
  const time = Date.UTC(2027, 1, 1, 11, 35, 0);
  const text = toOffsetISO(time);
  expect(text).toMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d[+-]\d\d:\d\d$/);
  expect(Date.parse(text)).toBe(time);
});

test('saveKickSession posts the times privately with the idempotency key', async () => {
  apiRequest.mockResolvedValue({id: 'x'});
  const start = Date.UTC(2027, 1, 1, 11, 35, 0);
  await saveKickSession(
    {start, end: start + 60000, kickTimes: [start + 1000]},
    'key-1',
  );
  expect(apiRequest).toHaveBeenCalledWith('/kicks/sessions', {
    method: 'POST',
    private: true,
    body: {
      start: toOffsetISO(start),
      end: toOffsetISO(start + 60000),
      kick_times: [toOffsetISO(start + 1000)],
    },
    headers: {'Idempotency-Key': 'key-1'},
  });
});

test('getKickSessions pages with limit and cursor', async () => {
  apiRequest.mockResolvedValue({items: [], next_cursor: null, total: 0});
  await getKickSessions();
  expect(apiRequest).toHaveBeenLastCalledWith('/kicks/sessions?limit=20', {
    private: true,
  });
  await getKickSessions({cursor: 'a b/c'});
  expect(apiRequest).toHaveBeenLastCalledWith(
    '/kicks/sessions?limit=20&cursor=a%20b%2Fc',
    {private: true},
  );
});

test('parseServerTime reads microsecond times from the server', () => {
  expect(parseServerTime('2026-12-08T09:22:11.400000Z')).toBe(
    Date.UTC(2026, 11, 8, 9, 22, 11, 400),
  );
  expect(parseServerTime('2026-12-08T09:22:11Z')).toBe(
    Date.UTC(2026, 11, 8, 9, 22, 11),
  );
  expect(parseServerTime(null)).toBeNaN();

  // Engines that reject microseconds must get milliseconds only.
  const parse = jest.spyOn(Date, 'parse');
  parseServerTime('2026-12-08T09:22:11.400000Z');
  expect(parse).toHaveBeenLastCalledWith('2026-12-08T09:22:11.400Z');
  parse.mockRestore();
});

test('refreshes the dashboard whenever its screen regains focus', async () => {
  apiRequest.mockReset();
  let onFocus;
  const navigation = {
    addListener: jest.fn((event, listener) => {
      onFocus = listener;
      return jest.fn();
    }),
  };
  apiRequest
    .mockResolvedValueOnce({current_week: 15})
    .mockResolvedValueOnce({current_week: 30});
  const Probe = () => {
    const {dashboard} = useKickDashboard(navigation);
    return <Text>{dashboard?.current_week}</Text>;
  };

  let renderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(<Probe />);
  });
  expect(apiRequest).toHaveBeenCalledTimes(1);
  expect(renderer.root.findByType(Text).props.children).toBe(15);

  await ReactTestRenderer.act(async () => {
    onFocus();
  });
  expect(apiRequest).toHaveBeenCalledTimes(2);
  expect(renderer.root.findByType(Text).props.children).toBe(30);
  await ReactTestRenderer.act(async () => renderer.unmount());
});
