import React from 'react';
import ReactTestRenderer, {act} from 'react-test-renderer';
import {Image} from 'react-native';
import HealthDashboardScreen from './HealthDashboardScreen';

const mockNavigate = jest.fn();

jest.mock('../../state/HealthDataContext', () => ({
  useHealthData: () => ({
    healthData: {weightLogs: []},
    hydrated: true,
  }),
}));

jest.mock('../../state/ThemeContext', () => ({
  useAppTheme: () => ({
    colors: require('../../theme/colors').colors,
    isDark: false,
  }),
}));

jest.mock('../../services/api/kickService', () => ({
  isKickCounterLocked: jest.fn(),
  useKickDashboard: () => ({dashboard: null}),
}));

test('Kegel exercise dashboard card matches the other card size and opens its guide', () => {
  let renderer;
  act(() => {
    renderer = ReactTestRenderer.create(
      <HealthDashboardScreen
        navigation={{navigate: mockNavigate}}
        showHeader={false}
      />,
    );
  });

  const cards = renderer.root.findAll(
    node =>
      typeof node.props.accessibilityLabel === 'string' &&
      /^(Weight|Baby kick counter|Doctor appointments|Hospital bag|Kegel exercise)\./.test(
        node.props.accessibilityLabel,
      ) &&
      typeof node.props.onPress === 'function',
  );
  const kegelCard = cards.find(button =>
    button.props.accessibilityLabel.startsWith('Kegel exercise.'),
  );
  const weightCard = cards.find(button =>
    button.props.accessibilityLabel.startsWith('Weight.'),
  );
  const cardLabels = new Set(
    cards.map(button => button.props.accessibilityLabel),
  );

  expect(cardLabels.size).toBe(5);
  expect(kegelCard).toBeDefined();
  expect(kegelCard.props.style[0]).toEqual(weightCard.props.style[0]);
  expect(kegelCard.findByType(Image).props.source).toBe(
    require('../../assets/images/health/kegel-exercise.png'),
  );
  act(() => kegelCard.props.onPress());
  expect(mockNavigate).toHaveBeenCalledWith('KegelExercise');
});
