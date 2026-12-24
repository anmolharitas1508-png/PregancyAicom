import React from 'react';
import ReactTestRenderer, {act} from 'react-test-renderer';
import {Image} from 'react-native';
import OnboardingOption from './OnboardingOption';

jest.mock('../../state/ThemeContext', () => ({
  useAppTheme: () => ({
    colors: require('../../theme/colors').colors,
    isDark: false,
  }),
}));

const MOTHER_ICON =
  'https://pregnancy-ai-backend-dev.vercel.app/static/onboarding/onboarding_mother.png';

const renderOption = props => {
  let renderer;
  act(() => {
    renderer = ReactTestRenderer.create(
      <OnboardingOption
        index={0}
        label="A Mother"
        value="mother"
        selected={false}
        onSelect={jest.fn()}
        accessibilityRole="radio"
        questionId="parent_role"
        {...props}
      />,
    );
  });
  return renderer;
};

test("a single-select option shows the option's icon_url picture", () => {
  const renderer = renderOption({iconUrl: MOTHER_ICON});
  const images = renderer.root.findAllByType(Image);
  expect(images).toHaveLength(1);
  expect(images[0].props.source).toEqual({uri: MOTHER_ICON});
});

test('without icon_url, or when the picture fails, no icon is shown', () => {
  expect(renderOption({}).root.findAllByType(Image)).toHaveLength(0);

  const renderer = renderOption({iconUrl: MOTHER_ICON});
  act(() => {
    renderer.root.findByType(Image).props.onError();
  });
  expect(renderer.root.findAllByType(Image)).toHaveLength(0);
});
