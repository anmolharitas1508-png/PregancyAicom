import React from 'react';
import ReactTestRenderer, {act} from 'react-test-renderer';
import {SvgXml} from 'react-native-svg';
import HealthTrackerCard from './HealthTrackerCard';
import {healthIcons} from '../../assets/icons/healthIcons';
import {FEATURE_ICON_INK} from '../../assets/icons/featureIcons';

let mockIsDark = false;
jest.mock('../../state/ThemeContext', () => ({
  useAppTheme: () => {
    const {colors} = require('../../theme/colors');
    return {colors, isDark: mockIsDark};
  },
}));

const render = props => {
  let renderer;
  act(() => {
    renderer = ReactTestRenderer.create(
      <HealthTrackerCard
        title="Weight"
        value="70 kg"
        updatedAt="Today"
        icon="heartPulse"
        onPress={jest.fn()}
        {...props}
      />,
    );
  });
  return renderer;
};

test('the six trackers have their own SVG icon', () => {
  expect(Object.keys(healthIcons).sort()).toEqual(
    ['bloodPressure', 'bloodSugar', 'mood', 'sleep', 'water', 'weight'].sort(),
  );
});

test('a card draws its SVG icon, or the named icon without one', () => {
  const svg = render({svgIcon: healthIcons.weight}).root.findByType(SvgXml);
  expect(svg.props.xml).toBe(healthIcons.weight);
  expect(render({}).root.findAllByType(SvgXml)).toHaveLength(0);
});

test('dark mode keeps the outline, as the icon tile stays light', () => {
  mockIsDark = true;
  try {
    const svg = render({svgIcon: healthIcons.sleep}).root.findByType(SvgXml);
    expect(svg.props.xml).toBe(healthIcons.sleep);
    expect(svg.props.xml).toContain(FEATURE_ICON_INK);
  } finally {
    mockIsDark = false;
  }
});
