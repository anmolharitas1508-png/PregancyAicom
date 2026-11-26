import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { FlatList, Text } from 'react-native';
import PregnancyWeekScreen from './PregnancyWeekScreen';

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(() => Promise.resolve(null)),
    setItem: jest.fn(() => Promise.resolve()),
  },
}));

jest.mock('../state/HealthDataContext', () => ({
  useHealthData: () => ({
    healthData: {
      pregnancyDatingMethod: 'doctor',
      pregnancyDueDate: '',
      pregnancyLmpDate: '',
    },
    hydrated: true,
  }),
}));

test('opens the pregnancy week screen with its calendar and 3D illustration', async () => {
  let renderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(
      <PregnancyWeekScreen navigation={{ navigate: jest.fn() }} />,
    );
    await Promise.resolve();
  });

  expect(
    renderer.root
      .findAllByType(Text)
      .some(text => text.props.children === 'PregnancyAI'),
  ).toBe(true);
  const calendarPager = renderer.root.findByType(FlatList);
  expect(calendarPager.props.horizontal).toBe(true);
  expect(
    renderer.root.findAllByProps({
      accessibilityLabel: 'Baby development at week 1',
    }).length,
  ).toBeGreaterThan(0);

  await ReactTestRenderer.act(async () => {
    renderer.unmount();
  });
});
