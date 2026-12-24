// Email verification gate in AuthProvider: unverified email/password users
// get no backend session (and so no Home) until Firebase confirms the email.
import React from 'react';
import ReactTestRenderer, {act} from 'react-test-renderer';
import {AuthProvider, useAuth} from './AuthContext';

let mockSignedInUser;
let mockCurrentUser;
const mockReloadEmailVerification = jest.fn();
const mockCreateBackendSession = jest.fn();
const mockGetOnboardingStatus = jest.fn();
const mockSignOutUser = jest.fn();
const mockUnregisterFcmDevice = jest.fn();
const mockUpdateMe = jest.fn();
let mockStoredProfile;

jest.mock('../services/authService', () => ({
  getLastSignIn: () => null,
  subscribeToSignIns: () => () => {},
  getCurrentUser: () => mockCurrentUser,
  isNewUser: () => false,
  reloadEmailVerification: (...args) => mockReloadEmailVerification(...args),
  signOutUser: (...args) => mockSignOutUser(...args),
  subscribeToAuthChanges: listener => {
    listener(mockSignedInUser);
    return jest.fn();
  },
}));
jest.mock('../services/deviceTokenService', () => ({
  unregisterFcmDevice: (...args) => mockUnregisterFcmDevice(...args),
}));
jest.mock('../services/userProfileService', () => ({
  getUserProfile: () => Promise.resolve(mockStoredProfile),
  profileFieldsFromUser: user => ({name: user.displayName, email: user.email}),
  removeUserProfile: jest.fn(),
  saveUserProfile: (uid, fields) => {
    mockStoredProfile = {...mockStoredProfile, ...fields, uid};
    return Promise.resolve(mockStoredProfile);
  },
}));
jest.mock('../services/api/sessionService', () => ({
  createBackendSession: (...args) => mockCreateBackendSession(...args),
  deleteMe: jest.fn(),
  getMe: jest.fn(),
  splitFullName: name => ({first_name: name, last_name: null}),
  updateMe: (...args) => mockUpdateMe(...args),
}));
jest.mock('../services/api/onboardingService', () => ({
  getOnboardingStatus: (...args) => mockGetOnboardingStatus(...args),
}));

const emailUser = verified => ({
  uid: 'email-user',
  displayName: 'Asha Rao',
  email: 'asha@example.com',
  emailVerified: verified,
  providerData: [{providerId: 'password'}],
});

const settle = () =>
  act(async () => {
    await new Promise(resolve => setTimeout(resolve, 0));
  });

const renderSignedIn = async () => {
  const probe = {};
  const Probe = () => {
    Object.assign(probe, useAuth());
    return null;
  };
  let tree;
  await act(async () => {
    tree = ReactTestRenderer.create(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );
  });
  await settle();
  return {probe, tree};
};

beforeEach(() => {
  mockStoredProfile = null;
  mockSignedInUser = emailUser(false);
  mockCurrentUser = mockSignedInUser;
  mockReloadEmailVerification.mockReset().mockResolvedValue(emailUser(false));
  mockCreateBackendSession
    .mockReset()
    .mockResolvedValue({id: 'b1', first_name: 'Asha'});
  mockGetOnboardingStatus
    .mockReset()
    .mockResolvedValue({completed: true, next_step_id: null});
  mockSignOutUser.mockReset().mockResolvedValue();
  mockUpdateMe.mockReset().mockResolvedValue({id: 'b1', first_name: 'Asha'});
});

test('signup/login: unverified email user is held on VerifyEmail with no backend session', async () => {
  const {probe, tree} = await renderSignedIn();

  expect(mockReloadEmailVerification).toHaveBeenCalledTimes(1);
  expect(probe.emailVerificationPending).toBe(true);
  expect(probe.initializing).toBe(false);
  expect(mockCreateBackendSession).not.toHaveBeenCalled();
  act(() => tree.unmount());
});

test('"I\'ve Verified" while still unverified stays pending', async () => {
  const {probe, tree} = await renderSignedIn();

  let verified;
  await act(async () => {
    verified = await probe.confirmEmailVerification();
  });

  expect(verified).toBe(false);
  expect(probe.emailVerificationPending).toBe(true);
  expect(mockCreateBackendSession).not.toHaveBeenCalled();
  act(() => tree.unmount());
});

test('"I\'ve Verified" after opening the link creates the session and opens the app', async () => {
  const {probe, tree} = await renderSignedIn();
  mockReloadEmailVerification.mockResolvedValue(emailUser(true));

  let verified;
  await act(async () => {
    verified = await probe.confirmEmailVerification();
  });
  await settle();

  expect(verified).toBe(true);
  expect(probe.emailVerificationPending).toBe(false);
  expect(mockCreateBackendSession).toHaveBeenCalledTimes(1);
  expect(probe.accountCheck).toBe('ready');
  act(() => tree.unmount());
});

test('app restart: cached "unverified" is re-checked, a since-verified user goes straight in', async () => {
  mockReloadEmailVerification.mockResolvedValue(emailUser(true));
  const {probe, tree} = await renderSignedIn();

  expect(probe.emailVerificationPending).toBe(false);
  expect(mockCreateBackendSession).toHaveBeenCalledTimes(1);
  act(() => tree.unmount());
});

test('app restart offline: stays blocked when Firebase cannot be reached', async () => {
  mockReloadEmailVerification.mockRejectedValue(
    Object.assign(new Error('offline'), {code: 'auth/network-request-failed'}),
  );
  const {probe, tree} = await renderSignedIn();

  expect(probe.emailVerificationPending).toBe(true);
  expect(probe.initializing).toBe(false);
  expect(mockSignOutUser).not.toHaveBeenCalled();
  expect(mockCreateBackendSession).not.toHaveBeenCalled();
  act(() => tree.unmount());
});

test('Google and phone users are never sent to VerifyEmail', async () => {
  for (const user of [
    {
      uid: 'g1',
      displayName: 'Asha',
      email: 'asha@gmail.com',
      emailVerified: true,
      providerData: [{providerId: 'google.com'}],
    },
    {
      uid: 'p1',
      displayName: 'Asha',
      email: null,
      phoneNumber: '+919876543210',
      providerData: [{providerId: 'phone'}],
    },
  ]) {
    mockSignedInUser = user;
    mockCurrentUser = user;
    mockCreateBackendSession.mockClear();
    const {probe, tree} = await renderSignedIn();
    expect(probe.emailVerificationPending).toBe(false);
    expect(mockCreateBackendSession).toHaveBeenCalledTimes(1);
    act(() => tree.unmount());
  }
  expect(mockReloadEmailVerification).not.toHaveBeenCalled();
});

test('backend EMAIL_NOT_VERIFIED sends the user back to VerifyEmail without signing out', async () => {
  mockSignedInUser = emailUser(true);
  mockCurrentUser = mockSignedInUser;
  mockCreateBackendSession.mockRejectedValue(
    Object.assign(new Error('Verify your email first.'), {
      status: 403,
      code: 'EMAIL_NOT_VERIFIED',
    }),
  );
  const {probe, tree} = await renderSignedIn();

  expect(probe.emailVerificationPending).toBe(true);
  expect(mockSignOutUser).not.toHaveBeenCalled();
  act(() => tree.unmount());
});

test('phone number from sign-up waits for verification, then is saved', async () => {
  const {probe, tree} = await renderSignedIn();
  await act(async () => {
    await probe.savePendingPhoneNumber('+919876543210');
  });
  expect(mockUpdateMe).not.toHaveBeenCalled();
  expect(mockStoredProfile.pendingPhoneNumber).toBe('+919876543210');

  mockReloadEmailVerification.mockResolvedValue(emailUser(true));
  await act(async () => {
    await probe.confirmEmailVerification();
  });
  await settle();
  await settle();

  expect(mockUpdateMe).toHaveBeenCalledWith({phone_number: '+919876543210'});
  expect(mockStoredProfile.pendingPhoneNumber).toBeNull();
  act(() => tree.unmount());
});
