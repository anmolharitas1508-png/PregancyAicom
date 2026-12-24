import React from 'react';
import ReactTestRenderer, {act} from 'react-test-renderer';
import {ThemeProvider} from '../../state/ThemeContext';
import DueDateCard, {formatFriendlyDate} from './DueDateCard';

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(() => Promise.resolve(null)),
    setItem: jest.fn(() => Promise.resolve()),
  },
}));

const renderCard = props => {
  let tree;
  act(() => {
    tree = ReactTestRenderer.create(
      <ThemeProvider>
        <DueDateCard onSetDate={jest.fn()} {...props} />
      </ThemeProvider>,
    );
  });
  return tree;
};

const textValues = tree =>
  tree.root
    .findAll(node => typeof node.props.children === 'string')
    .map(node => node.props.children);

describe('formatFriendlyDate', () => {
  test('formats a UTC date as "8 Jun 2027"', () => {
    expect(formatFriendlyDate(new Date(Date.UTC(2027, 5, 8)))).toBe(
      '8 Jun 2027',
    );
  });
});

describe('DueDateCard', () => {
  test('shows days to go, the due date, weeks left and progress', () => {
    const tree = renderCard({
      dueDate: new Date(Date.UTC(2026, 8, 17)),
      daysUntilDue: 189,
      progressPercent: 33,
    });

    expect(textValues(tree)).toEqual(
      expect.arrayContaining([
        'Baby countdown',
        '189',
        'days to go',
        '17 Sep 2026',
        'About 27 weeks to go · 33% done',
      ]),
    );
  });

  test('shows a past-due message without a negative countdown', () => {
    const tree = renderCard({
      dueDate: new Date(Date.UTC(2026, 2, 1)),
      daysUntilDue: -9,
      progressPercent: 100,
    });

    const texts = textValues(tree);
    expect(texts).toContain('Your estimated due date has passed');
    expect(texts).toContain('date passed');
    expect(texts).not.toContain('-9');
  });

  test('says when the due date is today', () => {
    const tree = renderCard({
      dueDate: new Date(Date.UTC(2026, 2, 1)),
      daysUntilDue: 0,
      progressPercent: 100,
    });
    expect(textValues(tree)).toEqual(
      expect.arrayContaining(['Due', 'today', 'Your due date is today']),
    );
  });

  test('prompts the user to set a date when pregnancy dates are missing', () => {
    const tree = renderCard({
      dueDate: null,
      daysUntilDue: null,
      progressPercent: null,
    });

    expect(textValues(tree)).toEqual(
      expect.arrayContaining([
        'Set your due date to start the countdown',
        'Not set',
      ]),
    );
  });

  test('tapping the card opens the date choice', () => {
    const onSetDate = jest.fn();
    const tree = renderCard({
      dueDate: null,
      daysUntilDue: null,
      progressPercent: null,
      onSetDate,
    });
    const [button] = tree.root.findAll(
      node => node.props.accessibilityRole === 'button' && node.props.onPress,
    );
    act(() => button.props.onPress());
    expect(onSetDate).toHaveBeenCalled();
  });
});
