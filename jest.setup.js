/* global jest */
jest.mock('@notifee/react-native', () =>
  require('@notifee/react-native/jest-mock'),
);

jest.mock('@react-native-firebase/app', () => ({
  getApps: jest.fn(() => []),
  initializeApp: jest.fn(() => ({})),
}));

jest.mock('@react-native-documents/picker', () => ({
  pick: jest.fn(),
  isKnownType: jest.fn(() => true),
  types: {images: 'images'},
}));

jest.mock('react-native-image-picker', () => ({
  launchCamera: jest.fn(),
  launchImageLibrary: jest.fn(),
}));

jest.mock('react-native-video', () => 'Video');

// Reanimated 4.7's bundled Jest mock still runs native-only initialisation
// (setCSSEventHandler) and crashes under Jest, so use a small JS mock that
// covers the APIs this app uses. Animations jump straight to their end value.
jest.mock('react-native-worklets', () => ({
  scheduleOnRN: (fn, ...args) => fn(...args),
  runOnJS: fn => fn,
}));
jest.mock('react-native-reanimated', () => {
  const ReactNative = require('react-native');
  const finish = (toValue, callback) => {
    if (typeof callback === 'function') {
      callback(true);
    }
    return toValue;
  };
  const identityEasing = () => t => t;
  const entering = {
    duration: () => entering,
    delay: () => entering,
    springify: () => entering,
    withInitialValues: () => entering,
  };
  const Animated = {
    View: ReactNative.View,
    Text: ReactNative.Text,
    Image: ReactNative.Image,
    ScrollView: ReactNative.ScrollView,
    createAnimatedComponent: Component => Component,
  };
  return {
    __esModule: true,
    default: Animated,
    ...Animated,
    Easing: {
      in: identityEasing,
      out: identityEasing,
      inOut: identityEasing,
      cubic: t => t,
      quad: t => t,
      linear: t => t,
    },
    ZoomIn: entering,
    FadeIn: entering,
    FadeInDown: entering,
    interpolateColor: (_value, _input, output) => output[0],
    useSharedValue: initial => ({value: initial}),
    useAnimatedStyle: updater => updater(),
    withTiming: (toValue, _config, callback) => finish(toValue, callback),
    withSpring: (toValue, _config, callback) => finish(toValue, callback),
    withDelay: (_delay, animation) => animation,
    cancelAnimation: () => {},
  };
});

jest.mock('@react-native-firebase/auth', () => ({
  getApps: jest.fn(() => []),
  getAuth: jest.fn(() => ({currentUser: null})),
  signInWithPhoneNumber: jest.fn(() =>
    Promise.reject(new Error('Firebase phone auth is unavailable in Jest.')),
  ),
  getAdditionalUserInfo: jest.fn(() => null),
  updateProfile: jest.fn(() => Promise.resolve()),
  signOut: jest.fn(() => Promise.resolve()),
}));
