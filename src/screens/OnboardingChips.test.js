import React from 'react';
import ReactTestRenderer, {act} from 'react-test-renderer';
import {Image, Text} from 'react-native';
import {chipGroupsOf} from './OnboardingStepsScreen';
import OnboardingChip from '../components/onboarding/OnboardingChip';

jest.mock('../state/ThemeContext', () => ({
  useAppTheme: () => ({
    colors: require('../theme/colors').colors,
    isDark: false,
  }),
}));

// Shape of "Anything we should be mindful of?" from GET /onboarding/steps.
const option = (value, label) => ({
  value,
  label,
  icon_url: `https://example.com/${value}.png`,
});
const mindfulOf = {
  id: 'mindful_of',
  type: 'multi_select',
  options: [
    option('smoking', 'Smoking'),
    option('diabetes', 'Diabetes'),
    option('none', 'None of these'),
    option('asthma', 'Asthma'),
  ],
  groups: [
    {
      id: 'lifestyle_risk_factors',
      title: 'Lifestyle risk factors',
      options: [option('smoking', 'Smoking')],
    },
    {
      id: 'pre_existing_conditions',
      title: 'Pre-existing conditions',
      options: [option('diabetes', 'Diabetes')],
    },
    {id: 'other', title: 'Other', options: [option('none', 'None of these')]},
  ],
};

test('chips follow the API groups and never drop an option', () => {
  const groups = chipGroupsOf(mindfulOf);
  expect(groups.map(group => group.title)).toEqual([
    'Lifestyle risk factors',
    'Pre-existing conditions',
    'Other',
    '',
  ]);
  // "asthma" is in options but in no group: still shown, at the end.
  expect(groups[3].options.map(item => item.value)).toEqual(['asthma']);
});

test('a multi-select step without groups is one untitled group', () => {
  const groups = chipGroupsOf({...mindfulOf, groups: undefined});
  expect(groups).toHaveLength(1);
  expect(groups[0].title).toBe('');
  expect(groups[0].options).toHaveLength(4);
});

test('a chip shows its icon and label and reports taps', () => {
  const onSelect = jest.fn();
  let tree;
  act(() => {
    tree = ReactTestRenderer.create(
      <OnboardingChip
        iconUrl="https://example.com/smoking.png"
        label="Smoking"
        onSelect={onSelect}
        questionId="mindful_of"
        selected
        value="smoking"
      />,
    );
  });
  expect(tree.root.findByType(Image).props.source).toEqual({
    uri: 'https://example.com/smoking.png',
  });
  expect(tree.root.findByType(Text).props.children).toBe('Smoking');
  const chip = tree.root.find(
    node => node.props.accessibilityRole === 'checkbox' && node.props.onPress,
  );
  expect(chip.props.accessibilityState.checked).toBe(true);
  act(() => chip.props.onPress());
  expect(onSelect).toHaveBeenCalledWith('mindful_of', 'smoking');
  act(() => tree.unmount());
});
