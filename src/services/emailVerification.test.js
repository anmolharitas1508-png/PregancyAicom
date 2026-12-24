// Firebase calls behind email verification (authService).
import {
  createUserWithEmailAndPassword,
  getAuth,
  getIdToken,
  reload,
  sendEmailVerification,
  verifyBeforeUpdateEmail,
} from '@react-native-firebase/auth';
import {getApps} from '@react-native-firebase/app';
import {saveUserProfile} from './userProfileService';
import {
  changeEmailBeforeVerification,
  getLastVerificationEmail,
  reloadEmailVerification,
  sendVerificationEmail,
  signUpWithEmail,
  subscribeToVerificationEmails,
} from './authService';

jest.mock('@react-native-firebase/auth', () => ({
  getAuth: jest.fn(),
  getAdditionalUserInfo: jest.fn(() => null),
  getIdToken: jest.fn(() => Promise.resolve('fresh-token')),
  createUserWithEmailAndPassword: jest.fn(),
  reload: jest.fn(() => Promise.resolve()),
  sendEmailVerification: jest.fn(() => Promise.resolve()),
  signInWithEmailAndPassword: jest.fn(),
  updateProfile: jest.fn(() => Promise.resolve()),
  verifyBeforeUpdateEmail: jest.fn(() => Promise.resolve()),
  onAuthStateChanged: jest.fn(),
  GoogleAuthProvider: {credential: jest.fn()},
  EmailAuthProvider: {credential: jest.fn()},
  PhoneAuthProvider: {credential: jest.fn()},
}));
jest.mock('./userProfileService', () => ({
  saveUserProfile: jest.fn(() => Promise.resolve({})),
}));

const unverified = {
  uid: 'u1',
  email: 'asha@example.com',
  emailVerified: false,
  providerData: [{providerId: 'password'}],
};

let authState;
beforeEach(() => {
  jest.clearAllMocks();
  getApps.mockReturnValue([{}]);
  authState = {currentUser: unverified};
  getAuth.mockReturnValue(authState);
});

describe('signup', () => {
  test('creates the account and sends the verification email', async () => {
    createUserWithEmailAndPassword.mockResolvedValue({user: unverified});

    await signUpWithEmail({
      name: 'Asha',
      email: ' asha@example.com ',
      password: 'Pass1234',
    });

    expect(createUserWithEmailAndPassword).toHaveBeenCalledTimes(1);
    expect(createUserWithEmailAndPassword.mock.calls[0][1]).toBe(
      'asha@example.com',
    );
    expect(sendEmailVerification).toHaveBeenCalledWith(unverified);
    expect(getLastVerificationEmail()).toEqual(
      expect.objectContaining({uid: 'u1', error: null}),
    );
    expect(saveUserProfile).toHaveBeenCalledWith('u1', {
      verificationEmailSentAt: expect.any(Number),
    });
  });

  test('a failed verification email does not fail the signup', async () => {
    createUserWithEmailAndPassword.mockResolvedValue({user: unverified});
    const sendError = Object.assign(new Error('quota'), {
      code: 'auth/too-many-requests',
    });
    sendEmailVerification.mockRejectedValueOnce(sendError);
    const listener = jest.fn();
    const unsubscribe = subscribeToVerificationEmails(listener);

    await expect(
      signUpWithEmail({name: 'Asha', email: 'asha@example.com', password: 'x'}),
    ).resolves.toEqual({user: unverified});

    expect(listener).toHaveBeenCalledWith({
      uid: 'u1',
      sentAt: null,
      error: sendError,
    });
    unsubscribe();
  });
});

describe('resend', () => {
  test('sends to the signed-in user and records the time', async () => {
    const sentAt = await sendVerificationEmail();
    expect(sendEmailVerification).toHaveBeenCalledWith(unverified);
    expect(typeof sentAt).toBe('number');
  });

  test('signed out: no email is sent', async () => {
    authState.currentUser = null;
    await expect(sendVerificationEmail()).rejects.toMatchObject({
      code: 'auth/no-current-user',
    });
    expect(sendEmailVerification).not.toHaveBeenCalled();
  });
});

describe('reloadEmailVerification', () => {
  test('still unverified: no token refresh', async () => {
    const fresh = await reloadEmailVerification();
    expect(reload).toHaveBeenCalledWith(unverified);
    expect(fresh.emailVerified).toBe(false);
    expect(getIdToken).not.toHaveBeenCalled();
  });

  test('verified: forces a new ID token for the backend', async () => {
    const verified = {...unverified, emailVerified: true};
    reload.mockImplementationOnce(async () => {
      authState.currentUser = verified;
    });
    const fresh = await reloadEmailVerification();
    expect(fresh).toBe(verified);
    expect(getIdToken).toHaveBeenCalledWith(verified, true);
  });
});

test('change email keeps the same account (verify before update)', async () => {
  await changeEmailBeforeVerification(' new@example.com ');
  expect(verifyBeforeUpdateEmail).toHaveBeenCalledWith(
    unverified,
    'new@example.com',
  );
  expect(createUserWithEmailAndPassword).not.toHaveBeenCalled();
});
