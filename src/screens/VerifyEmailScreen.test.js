import React from 'react';
import ReactTestRenderer, {act} from 'react-test-renderer';
import {Text} from 'react-native';
import VerifyEmailScreen from './VerifyEmailScreen';

const mockConfirm = jest.fn();
const mockLogout = jest.fn();
const mockSend = jest.fn();
let mockLastEmail;

jest.mock('../state/ThemeContext', () => ({
  useAppTheme: () => ({
    colors: require('../theme/colors').colors,
    isDark: false,
  }),
}));
jest.mock('../state/AuthContext', () => ({
  useAuth: () => ({
    user: {uid: 'u1', email: 'asha@example.com'},
    profile: {uid: 'u1'},
    confirmEmailVerification: (...args) => mockConfirm(...args),
    logout: (...args) => mockLogout(...args),
  }),
}));
jest.mock('../services/authService', () => ({
  changeEmailBeforeVerification: jest.fn(),
  getAuthErrorMessage: (_error, fallback) => fallback,
  getLastVerificationEmail: () => mockLastEmail,
  sendVerificationEmail: (...args) => mockSend(...args),
  subscribeToVerificationEmails: () => () => {},
}));

const textOf = tree =>
  tree.root
    .findAllByType(Text)
    .map(node =>
      [].concat(node.props.children).filter(c => typeof c === 'string').join(''),
    )
    .join('\n');

const buttonNamed = (tree, label) =>
  tree.root.find(
    node =>
      node.props.accessibilityRole === 'button' &&
      typeof node.props.onPress === 'function' &&
      (node.props.accessibilityLabel || '').startsWith(label),
  );

const render = () => {
  let tree;
  act(() => {
    tree = ReactTestRenderer.create(<VerifyEmailScreen />);
  });
  return tree;
};

beforeEach(() => {
  jest.useFakeTimers();
  mockConfirm.mockReset();
  mockLogout.mockReset().mockResolvedValue();
  mockSend.mockReset();
  mockLastEmail = {uid: 'u1', sentAt: Date.now(), error: null};
});
afterEach(() => jest.useRealTimers());

test('shows the registered email, inbox/spam help and a resend cooldown', () => {
  const tree = render();
  const text = textOf(tree);
  expect(text).toContain('Verify Your Email');
  expect(text).toContain('asha@example.com');
  expect(text).toContain('Spam');
  expect(text).toMatch(/Resend in 1:00|Resend in 0:59/);
  expect(buttonNamed(tree, 'Resend verification email in').props.disabled).toBe(
    true,
  );
  act(() => tree.unmount());
});

test('resend is allowed after 60 seconds and restarts the cooldown', async () => {
  mockSend.mockResolvedValue(Date.now() + 61000);
  const tree = render();
   
  for (let second = 0; second < 61; second += 1) {
    act(() => {
      jest.advanceTimersByTime(1000);
    });
  }
  expect(textOf(tree)).toContain('Resend Verification Email');
  const resend = buttonNamed(tree, 'Resend Verification Email');
  expect(resend.props.disabled).toBe(false);

  await act(async () => {
    resend.props.onPress();
  });
  expect(mockSend).toHaveBeenCalledTimes(1);
  expect(textOf(tree)).toContain('A new verification link was sent');
  act(() => tree.unmount());
});

test('"I\'ve Verified" while still pending explains what to do', async () => {
  mockConfirm.mockResolvedValue(false);
  const tree = render();
  await act(async () => {
    buttonNamed(tree, 'I’ve Verified My Email').props.onPress();
  });
  expect(mockConfirm).toHaveBeenCalledTimes(1);
  expect(textOf(tree)).toContain('not verified yet');
  act(() => tree.unmount());
});

test('a failed signup email is reported with a way to resend', () => {
  mockLastEmail = {uid: 'u1', sentAt: null, error: {code: 'x'}};
  const tree = render();
  expect(textOf(tree)).toContain('could not send the verification email');
  expect(buttonNamed(tree, 'Resend Verification Email').props.disabled).toBe(
    false,
  );
  act(() => tree.unmount());
});
