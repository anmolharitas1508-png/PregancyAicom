import React from 'react';
import ReactTestRenderer, {act} from 'react-test-renderer';
import {ThemeProvider} from '../../state/ThemeContext';
import TrimesterProgress, {
  TRIMESTERS,
  getTrimesterPercent,
} from './TrimesterProgress';

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(() => Promise.resolve(null)),
    setItem: jest.fn(() => Promise.resolve()),
  },
}));

const [first, second, third] = TRIMESTERS;

const textsOf = progress => {
  let tree;
  act(() => {
    tree = ReactTestRenderer.create(
      <ThemeProvider>
        <TrimesterProgress progress={progress} />
      </ThemeProvider>,
    );
  });
  const texts = tree.root
    .findAll(node => typeof node.props.children === 'string')
    .map(node => node.props.children);
  act(() => tree.unmount());
  return [...new Set(texts)];
};

describe('getTrimesterPercent', () => {
  test('week 15 day 0: first done, second partly, third empty', () => {
    const progress = {week: 15, day: 0, trimester: 'Second'};
    expect(getTrimesterPercent(first, progress)).toBe(100);
    expect(getTrimesterPercent(second, progress)).toBe(7);
    expect(getTrimesterPercent(third, progress)).toBe(0);
  });

  test('no dates means nothing filled', () => {
    expect(getTrimesterPercent(first, null)).toBe(0);
  });

  test('past 40 weeks stays at 100', () => {
    expect(getTrimesterPercent(third, {week: 42, day: 3})).toBe(100);
  });
});

describe('TrimesterProgress', () => {
  test('shows the week and labels like "2nd · now"', () => {
    const texts = textsOf({week: 15, day: 0, trimester: 'Second'});
    expect(texts).toEqual(
      expect.arrayContaining([
        'Trimester progress',
        'Week 15 of 40',
        '1st · done',
        '2nd · now',
        '3rd',
      ]),
    );
  });

  test('without dates asks to add them', () => {
    const texts = textsOf(null);
    expect(texts).toEqual(
      expect.arrayContaining(['Add dates', '1st', '2nd', '3rd']),
    );
  });
});
