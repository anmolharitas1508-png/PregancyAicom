import React from 'react';
import ReactTestRenderer, {act} from 'react-test-renderer';
import {Text} from 'react-native';
import KegelSessionScreen from './KegelSessionScreen';

let mockHealthData;
const mockGoBack = jest.fn();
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
  mockUpdateHealthData.mockClear();
});

afterEach(() => {
  jest.useRealTimers();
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
