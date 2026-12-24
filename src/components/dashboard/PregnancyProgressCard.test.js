import React from 'react';
import ReactTestRenderer, {act} from 'react-test-renderer';
import {Text} from 'react-native';
import {ThemeProvider} from '../../state/ThemeContext';
import PregnancyProgressCard from './PregnancyProgressCard';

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
        <PregnancyProgressCard onSetDate={jest.fn()} {...props} />
      </ThemeProvider>,
    );
  });
  return tree;
};

const flattenText = children => {
  if (Array.isArray(children)) {
    return children.flatMap(flattenText);
  }
  return typeof children === 'string' || typeof children === 'number'
    ? [String(children)]
    : [];
};

const textsOf = tree =>
  tree.root
    .findAllByType(Text)
    .flatMap(node => flattenText(node.props.children))
    .join('');

describe('PregnancyProgressCard', () => {
  test('shows current gestation, trimester, remaining time, percentage, and development', () => {
    const tree = renderCard({
      progress: {week: 26, day: 3, trimester: 'Second'},
      daysUntilDue: 102,
      progressPercent: 64,
      babyDevelopment: {
        week: 26,
        growth: 'The lungs start producing surfactant.',
      },
    });

    const text = textsOf(tree);
    [
      'Week 26',
      '26 Weeks 3 Days',
      'Second Trimester',
      'Remaining Pregnancy',
      '14 Weeks 4 Days',
      '64%',
      'Baby Development · Week 26',
      'The lungs start producing surfactant.',
    ].forEach(expected => expect(text).toContain(expected));
    expect(
      tree.root.findAll(
        node =>
          node.props.accessibilityRole === 'progressbar' &&
          node.props.accessibilityLabel ===
            'Circular pregnancy completion 64%',
      ),
    ).not.toHaveLength(0);
  });

  test('shows the week photo when one exists for the current week', () => {
    const withPhoto = renderCard({ 
      progress: {week: 12, day: 1, trimester: 'First'},
      daysUntilDue: 195,
      progressPercent: 30,
      babyDevelopment: {week: 12, growth: 'Reflexes are developing.'},
    });
    expect(
      withPhoto.root.findAll(
        node => node.props.accessibilityLabel === 'Baby at week 12',
      ),
    ).not.toHaveLength(0);

    // Week 42 is past the photo set, so it never has one.
    const withoutPhoto = renderCard({
      progress: {week: 42, day: 0, trimester: 'Third'},
      daysUntilDue: -14,
      progressPercent: 100,
      babyDevelopment: {week: 42, growth: 'Development continues to vary.'},
    });
    expect(
      withoutPhoto.root.findAll(
        node => node.props.accessibilityLabel === 'Baby at week 42',
      ),
    ).toHaveLength(0);
  });

  test('clamps remaining time to zero after the due date', () => {
    const tree = renderCard({
      progress: {week: 41, day: 2, trimester: 'Third'},
      daysUntilDue: -9,
      progressPercent: 100,
      babyDevelopment: {week: 41, growth: 'Development continues to vary.'},
    });

    const text = textsOf(tree);
    expect(text).toContain('0 Weeks 0 Days');
    expect(text).toContain('Estimated due date has passed');
  });

  test('keeps the date-setting action when pregnancy dates are missing', () => {
    const onSetDate = jest.fn();
    const tree = renderCard({
      progress: null,
      daysUntilDue: null,
      progressPercent: null,
      babyDevelopment: null,
      onSetDate,
    });

    expect(textsOf(tree)).toContain('Set pregnancy dates');
  });
});
