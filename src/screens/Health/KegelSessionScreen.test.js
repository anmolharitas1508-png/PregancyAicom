import React from 'react';
import ReactTestRenderer, {act} from 'react-test-renderer';
import {Text} from 'react-native';
import KegelSessionScreen from './KegelSessionScreen';

let mockHealthData;
const mockGoBack = jest.fn();

jest.mock('../../services/api/apiClient', () => ({apiRequest: jest.fn()}));
const {apiRequest} = require('../../services/api/apiClient');
const mockUpdateHealthData = jest.fn((key, updater) => {
  mockHealthData = {
    ...mockHealthData,
    [key]:
      typeof updater === 'function' ? updater(mockHealthData[key]) : updater,
  };
});

jest.mock('../../state/ThemeContext', () => ({
  useAppTheme: () => ({
    colors: {
      background: '#FFF8FB',
      surface: '#FFFFFF',
      border: '#DDDDDD',
      palePink: '#F6DCE5',
      pink: '#D85A7F',
      ink: '#111111',
      muted: '#777777',
    },
  }),
}));

jest.mock('../../state/HealthDataContext', () => ({
  useHealthData: () => ({
    healthData: mockHealthData,
    updateHealthData: mockUpdateHealthData,
  }),
}));

jest.mock('react-native-safe-area-context', () => {
  const ReactModule = require('react');
  const {View} = require('react-native');
  return {
    SafeAreaView: ({children}) => <View>{children}</View>,
  };
});

const allText = renderer =>
  renderer.root
    .findAllByType(Text)
    .map(node => [].concat(node.props.children).join(''));

const press = async (renderer, accessibilityLabel) => {
  const button = renderer.root.findAll(
    node =>
      node.props.accessibilityLabel === accessibilityLabel &&
      typeof node.props.onPress === 'function',
  )[0];
  await act(async () => button.props.onPress());
};

const render = () => {
  let renderer;
  act(() => {
    renderer = ReactTestRenderer.create(
      <KegelSessionScreen
        navigation={{goBack: mockGoBack}}
        route={{params: {targetRepetitions: 1}}}
      />,
    );
  });
  return renderer;
};

beforeEach(() => {
  mockHealthData = {kegelExerciseSessions: []};
  mockGoBack.mockClear();
  apiRequest.mockReset();
  apiRequest.mockRejectedValue({status: 0});
  mockUpdateHealthData.mockClear();
});

afterEach(() => {
  jest.useRealTimers();
});

test('a finished set is saved on the server and not kept on the phone', async () => {
  jest.useFakeTimers();
  apiRequest.mockResolvedValue({set: {}, progress: {}});
  const renderer = render();
  for (let second = 0; second < 9; second += 1) {
    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
  }
  expect(apiRequest).toHaveBeenCalledTimes(1);
  expect(apiRequest).toHaveBeenCalledWith(
    '/kegels/sets',
    expect.objectContaining({
      method: 'POST',
      body: expect.objectContaining({
        kind: 'full',
        repetitions: 1,
        hold_seconds: 3,
        rest_seconds: 3,
      }),
    }),
  );
  expect(allText(renderer)).toContain('Session saved.');
  expect(mockHealthData.kegelExerciseSessions).toEqual([]);
  act(() => renderer.unmount());
});

test('guided session counts down, pauses, resumes, and saves when complete', async () => {
  jest.useFakeTimers();
  const renderer = render();

  expect(allText(renderer)).toContain('Get ready');
  expect(allText(renderer)).toContain('Sit or lie comfortably and breathe normally.');

  await press(renderer, 'Pause session');
  await act(async () => {
    jest.advanceTimersByTime(4000);
  });
  expect(allText(renderer)).toContain('3');

  await press(renderer, 'Resume session');
  for (let second = 0; second < 3; second += 1) {
    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
  }
  expect(allText(renderer)).toContain('Squeeze');
  await act(async () => {
    jest.advanceTimersByTime(1000);
  });
  expect(allText(renderer)).toContain('2');

  for (let second = 0; second < 5; second += 1) {
    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
  }

  expect(allText(renderer)).toContain('Session complete');
  expect(mockHealthData.kegelExerciseSessions[0]).toMatchObject({
    repetitions: 1,
  });
  await press(renderer, 'Finish Kegel session');
  expect(mockGoBack).toHaveBeenCalledTimes(1);
  act(() => renderer.unmount());
});
