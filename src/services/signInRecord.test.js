// isNewUser is recorded from each sign-in (Firebase additionalUserInfo).
import {
  createUserWithEmailAndPassword,
  getAdditionalUserInfo,
  getAuth,
  signInWithEmailAndPassword,
} from '@react-native-firebase/auth';
import {getApps} from '@react-native-firebase/app';
import {
  confirmPhoneOtp,
  getLastSignIn,
  signInWithEmail,
  signUpWithEmail,
  subscribeToSignIns,
} from './authService';

jest.mock('@react-native-firebase/auth', () => ({
  getAuth: jest.fn(),
  getAdditionalUserInfo: jest.fn(),
  createUserWithEmailAndPassword: jest.fn(),
  signInWithEmailAndPassword: jest.fn(),
  updateProfile: jest.fn(() => Promise.resolve()),
  onAuthStateChanged: jest.fn(),
  GoogleAuthProvider: {credential: jest.fn()},
  EmailAuthProvider: {credential: jest.fn()},
  PhoneAuthProvider: {credential: jest.fn()},
}));

beforeEach(() => {
  jest.clearAllMocks();
  getApps.mockReturnValue([{}]);
  getAuth.mockReturnValue({currentUser: null});
});

describe('sign-in record', () => {
  test('signup is a new user and listeners are told', async () => {
    const listener = jest.fn();
    const unsubscribe = subscribeToSignIns(listener);
    createUserWithEmailAndPassword.mockResolvedValue({user: {uid: 'u1'}});
    getAdditionalUserInfo.mockReturnValue(null);

    await signUpWithEmail({name: 'Asha', email: 'a@x.com', password: 'Pass1234'});
    expect(getLastSignIn()).toEqual({uid: 'u1', isNewUser: true});
    expect(listener).toHaveBeenCalledWith({uid: 'u1', isNewUser: true});
    unsubscribe();
  });

  test('email login is never a new user', async () => {
    signInWithEmailAndPassword.mockResolvedValue({user: {uid: 'u2'}});
    await signInWithEmail({email: 'a@x.com', password: 'Pass1234'});
    expect(getLastSignIn()).toEqual({uid: 'u2', isNewUser: false});
  });

  test('phone sign-in uses additionalUserInfo.isNewUser', async () => {
    getAdditionalUserInfo.mockReturnValue({isNewUser: true});
    const confirmation = {confirm: jest.fn(() => Promise.resolve({user: {uid: 'p1'}}))};
    await confirmPhoneOtp(confirmation, '123456');
    expect(getLastSignIn()).toEqual({uid: 'p1', isNewUser: true});

    getAdditionalUserInfo.mockReturnValue({isNewUser: false});
    await confirmPhoneOtp(confirmation, '123456');
    expect(getLastSignIn()).toEqual({uid: 'p1', isNewUser: false});
  });
});
