import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import {FlatList, StyleSheet, Text, View} from 'react-native';
import PregnancyWeekScreen from './PregnancyWeekScreen';
import {ThemeProvider} from '../state/ThemeContext';
import WeekDetailCard from '../components/pregnancyWeeks/WeekDetailCard';
import {getPregnancyWeek} from '../data/pregnancyWeeks';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {addDays, formatUtcDate} from '../utils/healthDates';

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(() => Promise.resolve(null)),
    setItem: jest.fn(() => Promise.resolve()),
  },
}));

let mockHealthData;
jest.mock('../state/HealthDataContext', () => ({
  useHealthData: () => ({
    healthData: mockHealthData,
    hydrated: true,
  }),
}));

beforeEach(() => {
  mockHealthData = {
    pregnancyDatingMethod: 'doctor',
    pregnancyDueDate: '',
    pregnancyLmpDate: '',
  };
});

test('opens the pregnancy week screen with its calendar and 3D illustration', async () => {
  let renderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(
      <ThemeProvider>
        <PregnancyWeekScreen navigation={{ navigate: jest.fn() }} />
      </ThemeProvider>,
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
  expect(
    renderer.root.findAll(
      node =>
        [
          'Details',
          'Symptoms',
          'Care',
          'Weight',
          'Previous week',
          'Next week',
        ].includes(
          node.props.accessibilityLabel,
        ),
    ),
  ).toHaveLength(0);

  await ReactTestRenderer.act(async () => {
    renderer.unmount();
  });
});

test('keeps early-structures length and weight visible in dark mode', async () => {
  AsyncStorage.getItem.mockResolvedValue('dark');
  let renderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(
      <ThemeProvider>
        <WeekDetailCard details={getPregnancyWeek(5)} />
      </ThemeProvider>,
    );
    await Promise.resolve();
  });

  const textNodes = renderer.root.findAllByType(Text);
  [
    {value: 'Length', color: '#F46BB5'},
    {value: 'Weight', color: '#F46BB5'},
    {value: 'About 2 mm', color: '#FFFFFF'},
    {value: 'Under 1 g', color: '#FFFFFF'},
  ].forEach(({value, color}) => {
    const text = textNodes.find(node => node.props.children === value);
    expect(text).toBeDefined();
    expect(StyleSheet.flatten(text.props.style).color).toBe(color);
  });

  const metricCards = renderer.root.findAllByType(View).filter(node => {
    const style = StyleSheet.flatten(node.props.style || {});
    return style.minHeight === 70;
  });
  expect(metricCards).toHaveLength(2);
  metricCards.forEach(card => {
    expect(StyleSheet.flatten(card.props.style).backgroundColor).toBe(
      '#101225',
    );
  });

  await ReactTestRenderer.act(async () => {
    renderer.unmount();
  });
  AsyncStorage.getItem.mockResolvedValue(null);
});

test('updates the selected week when the pregnancy due date changes', async () => {
  const today = new Date();
  const todayUtc = new Date(
    Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()),
  );
  mockHealthData = {
    pregnancyDatingMethod: 'doctor',
    pregnancyDueDate: formatUtcDate(addDays(todayUtc, 182)),
    pregnancyLmpDate: '',
  };

  let renderer;
  const renderScreen = () => (
    <ThemeProvider>
      <PregnancyWeekScreen navigation={{navigate: jest.fn()}} />
    </ThemeProvider>
  );
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(renderScreen());
  });
  expect(
    renderer.root.findAllByType(Text).some(node =>
      String(node.props.children).startsWith('15 weeks,'),
    ),
  ).toBe(true);

  mockHealthData = {
    ...mockHealthData,
    pregnancyDueDate: formatUtcDate(addDays(todayUtc, 77)),
  };
  await ReactTestRenderer.act(async () => {
    renderer.update(renderScreen());
  });
  expect(
    renderer.root.findAllByType(Text).some(node =>
      String(node.props.children).startsWith('30 weeks,'),
    ),
  ).toBe(true);

  await ReactTestRenderer.act(async () => renderer.unmount());
});
