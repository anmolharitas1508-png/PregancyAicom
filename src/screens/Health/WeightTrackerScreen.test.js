import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { Text, TextInput } from 'react-native';
import { WeightTrackerScreen } from './HealthTrackerScreens';
import HealthBottomSheet from '../../components/health/HealthBottomSheet';

jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default,
);

const mockUpdateHealthData = jest.fn();
jest.mock('../../state/HealthDataContext', () => ({
  useHealthData: () => ({
    healthData: { weightLogs: [], prePregnancyWeightKg: null, weightKg: null },
    updateHealthData: mockUpdateHealthData,
    hydrated: true,
  }),
}));

const hasText = (renderer, value) =>
  renderer.root
    .findAllByType(Text)
    .some(text => text.props.children === value);

test('add weight opens the sheet and saving stores one entry then closes', async () => {
  let renderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(
      <WeightTrackerScreen navigation={{ goBack: jest.fn() }} />,
    );
  });

  // The form is no longer permanently visible.
  expect(renderer.root.findByType(HealthBottomSheet).props.visible).toBe(false);
  expect(hasText(renderer, 'Save weight')).toBe(false);
  // Current weight and baseline sections are still on the main screen.
  expect(hasText(renderer, 'Current weight')).toBe(true);
  expect(hasText(renderer, 'Pre-pregnancy baseline (optional)')).toBe(true);

  await ReactTestRenderer.act(async () => {
    renderer.root.findByProps({ accessibilityLabel: 'Add weight' }).props.onPress();
  });
  expect(renderer.root.findByType(HealthBottomSheet).props.visible).toBe(true);
  expect(hasText(renderer, 'Save weight')).toBe(true);

  const weightInput = renderer.root
    .findAllByType(TextInput)
    .find(input => input.props.placeholder === 'Enter weight in kg');
  await ReactTestRenderer.act(async () => {
    weightInput.props.onChangeText('64.2');
  });
  await ReactTestRenderer.act(async () => {
    renderer.root
      .findAll(node => node.props.accessibilityRole === 'button' &&
        node.props.onPress &&
        node.findAllByType(Text).some(t => t.props.children === 'Save weight'))[0]
      .props.onPress();
  });

  const logCalls = mockUpdateHealthData.mock.calls.filter(
    ([key]) => key === 'weightLogs',
  );
  expect(logCalls).toHaveLength(1);
  expect(logCalls[0][1]([])).toEqual([
    expect.objectContaining({ weightKg: 64.2, notes: '' }),
  ]);
  expect(mockUpdateHealthData).toHaveBeenCalledWith('weightKg', 64.2);
  expect(renderer.root.findByType(HealthBottomSheet).props.visible).toBe(false);

  await ReactTestRenderer.act(async () => {
    renderer.unmount();
  });
});
