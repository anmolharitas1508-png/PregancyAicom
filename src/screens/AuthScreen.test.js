import React from 'react';
import ReactTestRenderer, {act} from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {SafeAreaView} from 'react-native-safe-area-context';
import {StatusBar, StyleSheet, TextInput, View} from 'react-native';
import AuthScreen from './AuthScreen';
import {ThemeProvider} from '../state/ThemeContext';

jest.mock('@react-native-async-storage/async-storage', () => {
  const values = {};
  return {
    __esModule: true,
    default: {
      getItem: jest.fn(async key => values[key] || null),
      setItem: jest.fn(async (key, value) => {
        values[key] = value;
      }),
    },
  };
});
jest.mock('../state/PhoneAuthContext', () => ({
  usePhoneAuth: () => ({requestOtp: jest.fn()}),
}));
jest.mock('../state/AuthContext', () => ({
  useAuth: () => ({
    refreshUser: jest.fn(),
    refreshBackendSession: jest.fn(),
    updateBackendUser: jest.fn(),
    beginSignup: jest.fn(),
    cancelSignup: jest.fn(),
  }),
}));

const textsOf = tree =>
  tree.root.findAll(node => typeof node.props.children === 'string')
    .map(node => node.props.children);

const render = async initialTab => {
  let tree;
  await act(async () => {
    tree = ReactTestRenderer.create(
      <ThemeProvider>
        <AuthScreen
          navigation={{navigate: jest.fn()}}
          route={{params: {}}}
          initialTab={initialTab}
        />
      </ThemeProvider>,
    );
    await Promise.resolve();
  });
  return tree;
};

describe('AuthScreen', () => {
  test('opens on the Login tab and switches to Register', async () => {
    const tree = await render('login');
    expect(textsOf(tree)).toContain('Welcome Back!');
    const registerTab = tree.root.findAll(
      node =>
        node.props.accessibilityRole === 'tab' &&
        typeof node.props.onPress === 'function',
    )[1];
    act(() => registerTab.props.onPress());
    expect(textsOf(tree)).toContain('Create Your Account');
  });

  test('keeps Create Account disabled until the form is valid', async () => {
    const tree = await render('register');
    const button = tree.root.find(
      node =>
        node.props.accessibilityLabel === 'Create Account' &&
        node.props.accessibilityState,
    );
    expect(button.props.accessibilityState.disabled).toBe(true);
  });

  test('uses the saved dark palette on the login screen', async () => {
    await AsyncStorage.setItem('@pregnancy_aico/appearance', 'dark');
    const tree = await render('login');
    const screen = tree.root.findByType(SafeAreaView);
    const statusBar = tree.root.findByType(StatusBar);
    const authCard = tree.root
      .findAllByType(View)
      .find(
        node => StyleSheet.flatten(node.props.style || {}).maxWidth === 440,
      );
    const tabList = tree.root.find(
      node => node.props.accessibilityRole === 'tablist',
    );
    const emailInput = tree.root.findAllByType(TextInput)[0];

    expect(StyleSheet.flatten(screen.props.style).backgroundColor).toBe(
      '#101225',
    );
    expect(StyleSheet.flatten(authCard.props.style).backgroundColor).toBe(
      '#1D203B',
    );
    expect(StyleSheet.flatten(tabList.props.style).backgroundColor).toBe(
      '#A78BFA',
    );
    expect(StyleSheet.flatten(emailInput.props.style).color).toBe('#FFFFFF');
    expect(statusBar.props.barStyle).toBe('light-content');
  });
});
