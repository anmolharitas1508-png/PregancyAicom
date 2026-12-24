import React from 'react';
import ReactTestRenderer, {act} from 'react-test-renderer';
import AccountCheckScreen, {greetingFor, greetingName} from './AccountCheckScreen';

let mockAuth;
jest.mock('../../state/AuthContext', () => ({
  useAuth: () => mockAuth,
}));
jest.mock('../../state/ThemeContext', () => ({
  useAppTheme: () => ({
    colors: require('../../theme/colors').colors,
    isDark: false,
  }),
}));
jest.mock('react-native-safe-area-context', () => {
  const {View} = require('react-native');
  const {createContext} = require('react');
  return {SafeAreaView: View, SafeAreaInsetsContext: createContext(null)};
});

const textOf = tree =>
  tree.root
    .findAll(node => typeof node.props.children === 'string')
    .map(node => node.props.children)
    .join(' | ');

const stepLabels = tree =>
  tree.root
    .findAll(
      node =>
        typeof node.props.accessibilityLabel === 'string' &&
        /, (done|in progress|waiting)$/.test(node.props.accessibilityLabel),
    )
    .map(node => node.props.accessibilityLabel)
    .filter((label, index, all) => all.indexOf(label) === index);

const render = (isNewUser = false) => {
  let tree;
  act(() => {
    tree = ReactTestRenderer.create(<AccountCheckScreen isNewUser={isNewUser} />);
  });
  return tree;
};

const rerender = (tree, isNewUser = false) =>
  act(() => tree.update(<AccountCheckScreen isNewUser={isNewUser} />));

describe('AccountCheckScreen loading view', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockAuth = {
      accountCheck: 'checking',
      accountCheckError: null,
      retryAccountCheck: jest.fn(() => Promise.resolve()),
      logout: jest.fn(),
      backendUser: null,
      onboardingStatus: null,
    };
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  test('signup shows "Welcome back, Mommy" and never the name', () => {
    mockAuth.backendUser = {first_name: 'Asha'};
    const tree = render(true);
    expect(textOf(tree)).toContain('Welcome back, Mommy');
    expect(textOf(tree)).not.toContain('Asha');
    act(() => tree.unmount());
  });

  test('login with a name greets by first name, capitalised', () => {
    mockAuth.backendUser = {first_name: '  asha  '};
    const tree = render(false);
    expect(textOf(tree)).toContain('Welcome back, Asha');
    act(() => tree.unmount());
  });

  test('login without a name shows "Welcome back, Mommy"', () => {
    mockAuth.backendUser = {first_name: null};
    const tree = render(false);
    expect(textOf(tree)).toContain('Welcome back, Mommy');
    act(() => tree.unmount());
  });

  test('no greeting until /auth/session returns (no "Mommy" flash)', () => {
    const tree = render(false);
    expect(textOf(tree)).not.toContain('Welcome back');
    // The space is kept so the layout does not jump.
    expect(textOf(tree)).toContain(' ');
    mockAuth = {...mockAuth, backendUser: {first_name: 'Asha'}};
    rerender(tree);
    expect(textOf(tree)).toContain('Welcome back, Asha');
    expect(textOf(tree)).not.toContain('Mommy');
    act(() => tree.unmount());
  });

  test('returning user: steps, "Preparing your week" and returning subtitles', () => {
    const tree = render(false);
    expect(stepLabels(tree)).toEqual([
      'Signing you in, in progress',
      'Checking your profile, waiting',
      'Preparing your week, waiting',
    ]);
    expect(textOf(tree)).toContain('Getting your journey ready');

    mockAuth = {...mockAuth, backendUser: {first_name: 'Asha'}};
    rerender(tree);
    expect(stepLabels(tree)[1]).toBe('Checking your profile, in progress');
    expect(textOf(tree)).toContain('Looking up your answers');

    mockAuth = {...mockAuth, onboardingStatus: {completed: true}};
    rerender(tree);
    expect(stepLabels(tree)).toEqual([
      'Signing you in, done',
      'Checking your profile, done',
      'Preparing your week, done',
    ]);
    expect(textOf(tree)).toContain('Almost there, Mommy');
    act(() => tree.unmount());
  });

  test('questions still to answer: "Loading your questions" and question subtitles', () => {
    const tree = render(true);
    expect(stepLabels(tree)[2]).toBe('Loading your questions, waiting');
    expect(textOf(tree)).toContain('Setting things up for you');

    mockAuth = {...mockAuth, backendUser: {first_name: ''}};
    rerender(tree, true);
    expect(textOf(tree)).toContain('Getting your questions ready');

    mockAuth = {...mockAuth, onboardingStatus: {completed: false}};
    rerender(tree, true);
    expect(stepLabels(tree)[2]).toBe('Loading your questions, done');
    expect(textOf(tree)).toContain('Just a few questions to go');
    act(() => tree.unmount());
  });

  test('the server status wins over isNewUser for step 3 and subtitles', () => {
    // Logged in (not new), but questions are still unanswered.
    mockAuth = {
      ...mockAuth,
      backendUser: {first_name: 'Asha'},
      onboardingStatus: {completed: false},
    };
    const loginIncomplete = render(false);
    expect(stepLabels(loginIncomplete)[2]).toBe('Loading your questions, done');
    expect(textOf(loginIncomplete)).toContain('Just a few questions to go');
    act(() => loginIncomplete.unmount());

    // New on this device, but the server says everything is answered.
    mockAuth = {...mockAuth, onboardingStatus: {completed: true}};
    const newComplete = render(true);
    expect(stepLabels(newComplete)[2]).toBe('Preparing your week, done');
    expect(textOf(newComplete)).toContain('Almost there, Mommy');
    act(() => newComplete.unmount());
  });

  test('"mama" never appears', () => {
    const states = [
      {backendUser: null, onboardingStatus: null},
      {backendUser: {first_name: ''}, onboardingStatus: null},
      {backendUser: {first_name: 'Asha'}, onboardingStatus: {completed: true}},
      {backendUser: {first_name: ''}, onboardingStatus: {completed: false}},
    ];
    [true, false].forEach(isNewUser =>
      states.forEach(state => {
        mockAuth = {...mockAuth, ...state};
        const tree = render(isNewUser);
        expect(textOf(tree).toLowerCase()).not.toContain('mama');
        act(() => tree.unmount());
      }),
    );
  });

  test('offers a retry after 12 seconds that re-runs the same check', () => {
    const tree = render();
    expect(textOf(tree)).not.toContain('Retry');
    act(() => {
      jest.advanceTimersByTime(12000);
    });
    expect(textOf(tree)).toContain('Retry');
    const retry = tree.root.find(
      node => node.props.accessibilityRole === 'button' && node.props.onPress,
    );
    act(() => {
      retry.props.onPress();
    });
    expect(mockAuth.retryAccountCheck).toHaveBeenCalledTimes(1);
    act(() => tree.unmount());
  });

  test('the error view is unchanged', () => {
    mockAuth = {
      ...mockAuth,
      accountCheck: 'error',
      accountCheckError: {status: 0, message: 'Network error.'},
    };
    const tree = render();
    expect(textOf(tree)).toContain('You are offline');
    expect(textOf(tree)).toContain('Try again');
    act(() => tree.unmount());
  });
});

describe('greeting helpers', () => {
  test('first name only, trimmed, first letter capitalised', () => {
    expect(greetingName('  asha rao ')).toBe('Asha');
    expect(greetingName('')).toBe('');
    expect(greetingName(null)).toBe('');
    expect(greetingFor(false, {first_name: 'priya'})).toBe('Welcome back, Priya');
    expect(greetingFor(true, {first_name: 'priya'})).toBe('Welcome back, Mommy');
    expect(greetingFor(false, {first_name: ''})).toBe('Welcome back, Mommy');
  });
});
