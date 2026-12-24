import React from 'react';
import ReactTestRenderer, {act} from 'react-test-renderer';
import {Image, Text} from 'react-native';
import KegelExerciseScreen from './KegelExerciseScreen';
const mockNavigate = jest.fn();

let mockHealthData;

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

const render = () => {
  let renderer;
  act(() => {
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
});

test('Kegel guide shows practice steps and safety advice', () => {
  const renderer = render();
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
  const renderer = render();
  await press(renderer, hasButton('Start Session'));

  expect(mockNavigate).toHaveBeenCalledWith('KegelSession', {
    targetRepetitions: 10,
  });
  act(() => renderer.unmount());
});

test('Quick set opens a shorter five-repetition session', async () => {
  const renderer = render();
  await press(
    renderer,
    node => node.props.accessibilityLabel === 'Quick set. 5 reps, about a minute',
  );

  expect(mockNavigate).toHaveBeenCalledWith('KegelSession', {
    targetRepetitions: 5,
  });
  act(() => renderer.unmount());
});
