/* global jest */
jest.mock('@notifee/react-native', () =>
  require('@notifee/react-native/jest-mock'),
);

jest.mock('@react-native-firebase/app', () => ({
  getApps: jest.fn(() => []),
  initializeApp: jest.fn(() => ({})),
}));

jest.mock('@react-native-firebase/messaging', () => ({
  __esModule: true,
  default: () => ({
    isDeviceRegisteredForRemoteMessages: true,
    getToken: jest.fn(() => Promise.resolve('test-fcm-token')),
    onTokenRefresh: jest.fn(() => jest.fn()),
    onMessage: jest.fn(() => jest.fn()),
    onNotificationOpenedApp: jest.fn(() => jest.fn()),
    getInitialNotification: jest.fn(() => Promise.resolve(null)),
    setBackgroundMessageHandler: jest.fn(),
    registerDeviceForRemoteMessages: jest.fn(() => Promise.resolve()),
  }),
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
  onAuthStateChanged: jest.fn((_auth, listener) => {
    listener(null);
    return () => {};
  }),
  createUserWithEmailAndPassword: jest.fn(() =>
    Promise.reject(new Error('Firebase email auth is unavailable in Jest.')),
  ),
  signInWithEmailAndPassword: jest.fn(() =>
    Promise.reject(new Error('Firebase email auth is unavailable in Jest.')),
  ),
  sendPasswordResetEmail: jest.fn(() => Promise.resolve()),
  signInWithCredential: jest.fn(() =>
    Promise.reject(new Error('Firebase Google auth is unavailable in Jest.')),
  ),
  GoogleAuthProvider: {credential: jest.fn(idToken => ({idToken}))},
}));

jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: {
    configure: jest.fn(),
    hasPlayServices: jest.fn(() => Promise.resolve(true)),
    signIn: jest.fn(() => Promise.resolve({type: 'cancelled', data: null})),
    signOut: jest.fn(() => Promise.resolve(null)),
  },
  isErrorWithCode: jest.fn(error => Boolean(error?.code)),
  isSuccessResponse: jest.fn(response => response?.type === 'success'),
  statusCodes: {
    SIGN_IN_CANCELLED: 'SIGN_IN_CANCELLED',
    IN_PROGRESS: 'IN_PROGRESS',
    PLAY_SERVICES_NOT_AVAILABLE: 'PLAY_SERVICES_NOT_AVAILABLE',
  },
}));
