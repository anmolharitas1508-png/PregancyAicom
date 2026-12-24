import React from 'react';
import ReactTestRenderer, {act} from 'react-test-renderer';
import {AuthProvider, useAuth} from './AuthContext';
import {getSignedInRoute} from '../navigation/rootstack';
import {savedAnswersOf} from '../screens/OnboardingStepsScreen';

// A Google user who is already signed in with Firebase (as after
// "Continue with Google", or on app start with a saved session).
const googleUser = {
  uid: 'google-user',
  displayName: 'Asha Rao',
  email: 'asha@example.com',
  providerData: [{providerId: 'google.com'}],
};

const mockCreateBackendSession = jest.fn();
const mockGetOnboardingStatus = jest.fn();
const mockSignOutUser = jest.fn();
const mockUnregisterFcmDevice = jest.fn();
let mockStoredProfile;

jest.mock('../services/authService', () => ({
  getLastSignIn: () => null,
  subscribeToSignIns: () => () => {},
  getCurrentUser: () => googleUser,
  isNewUser: () => false,
  signOutUser: (...args) => mockSignOutUser(...args),
  subscribeToAuthChanges: listener => {
    listener(googleUser);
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
  updateMe: jest.fn(),
}));
jest.mock('../services/api/onboardingService', () => ({
  getOnboardingStatus: (...args) => mockGetOnboardingStatus(...args),
}));

const backendProfile = {id: 'u1', first_name: 'Asha', last_name: 'Rao'};
const networkError = Object.assign(
  new Error('Network error. Check your internet connection and try again.'),
  {status: 0},
);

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
  // Let the profile load, POST /auth/session and GET /onboarding/status settle.
  await act(async () => {
    await new Promise(resolve => setTimeout(resolve, 0));
  });
  return {probe, tree};
};

const routeFor = probe =>
  getSignedInRoute(
    probe.user,
    {},
    probe.signupInProgress,
    probe.onboardingStatus,
    probe.needsProfileName,
  );

describe('Continue with Google: where the user goes', () => {
  beforeEach(() => {
    mockStoredProfile = null;
    mockCreateBackendSession.mockReset().mockResolvedValue(backendProfile);
    mockGetOnboardingStatus.mockReset();
    mockSignOutUser.mockReset().mockResolvedValue();
  });

  test('1. existing registered Google user goes straight to Home', async () => {
    mockGetOnboardingStatus.mockResolvedValue({
      completed: true,
      next_step_id: null,
      answered_step_ids: ['role', 'due_date'],
      total_steps: 2,
    });
    const {probe, tree} = await renderSignedIn();

    expect(mockCreateBackendSession).toHaveBeenCalledTimes(1);
    expect(probe.accountCheck).toBe('ready');
    expect(routeFor(probe)).toBe('Home');
    // The backend's answer is remembered on this device.
    expect(mockStoredProfile.backendOnboardingCompleted).toBe(true);
    act(() => tree.unmount());
  });

  test('2. new Google user goes to the questionnaire, not Home', async () => {
    mockGetOnboardingStatus.mockResolvedValue({
      completed: false,
      next_step_id: 'role',
      answered_step_ids: [],
      total_steps: 5,
    });
    const {probe, tree} = await renderSignedIn();

    expect(probe.accountCheck).toBe('ready');
    expect(routeFor(probe)).toBe('PregnancyQuestionnaire');
    act(() => tree.unmount());
  });

  test('after the last API question the user goes straight to Home', async () => {
    mockGetOnboardingStatus.mockResolvedValue({
      completed: false,
      next_step_id: 'role',
      answered_step_ids: [],
      total_steps: 9,
    });
    const {probe, tree} = await renderSignedIn();
    expect(routeFor(probe)).toBe('PregnancyQuestionnaire');

    // The server has not marked onboarding complete yet: Home opens anyway.
    await act(async () => {
      await probe.completeOnboarding({
        completed: false,
        next_step_id: null,
        answered_step_ids: [],
        total_steps: 9,
      });
    });
    expect(routeFor(probe)).toBe('Home');
    expect(mockStoredProfile.onboardingCompleted).toBe(true);
    act(() => tree.unmount());
  });

  test('3. existing Google user with an unfinished questionnaire goes back to it', async () => {
    // Firebase says this is not a new user, but the backend decides.
    mockGetOnboardingStatus.mockResolvedValue({
      completed: false,
      next_step_id: 'due_date',
      answered_step_ids: ['role'],
      total_steps: 5,
    });
    const {probe, tree} = await renderSignedIn();

    expect(routeFor(probe)).toBe('PregnancyQuestionnaire');
    expect(probe.onboardingStatus.next_step_id).toBe('due_date');
    act(() => tree.unmount());
  });

  test('4. answers saved before the app closed are shown again', () => {
    const saved = savedAnswersOf([
      {id: 'role', type: 'single_select', answered: true, value: 'mother'},
      {
        id: 'weight',
        type: 'measurement',
        answered: true,
        value: {unit: 'kg', value: 62},
      },
      {id: 'allergies', type: 'multi_select', answered: true, skipped: true, value: null},
      {id: 'due_date', type: 'date_choice', answered: false, value: null},
    ]);

    expect(saved).toEqual({
      role: 'mother',
      weight: {unit: 'kg', value: '62'},
    });
  });

  test('5. backend failure shows an error and keeps the user signed in', async () => {
    mockCreateBackendSession.mockRejectedValue(networkError);
    const {probe, tree} = await renderSignedIn();

    expect(probe.accountCheck).toBe('error');
    expect(probe.accountCheckError.status).toBe(0);
    expect(probe.isAuthenticated).toBe(true);
    expect(mockSignOutUser).not.toHaveBeenCalled();

    // "Try again" once the network is back.
    mockCreateBackendSession.mockResolvedValue(backendProfile);
    mockGetOnboardingStatus.mockResolvedValue({
      completed: true,
      next_step_id: null,
      answered_step_ids: [],
      total_steps: 0,
    });
    await act(async () => {
      await probe.retryAccountCheck();
    });
    expect(probe.accountCheck).toBe('ready');
    expect(routeFor(probe)).toBe('Home');
    act(() => tree.unmount());
  });

  test('5b. offline, but onboarding was confirmed on this device: Home is allowed', async () => {
    mockStoredProfile = {uid: googleUser.uid, backendOnboardingCompleted: true};
    mockCreateBackendSession.mockRejectedValue(networkError);
    const {probe, tree} = await renderSignedIn();

    expect(probe.accountCheck).toBe('offline');
    expect(routeFor(probe)).toBe('Home');
    act(() => tree.unmount());
  });

  test('401 from the backend signs out, as the API asks', async () => {
    mockCreateBackendSession.mockRejectedValue(
      Object.assign(new Error('Please sign in again.'), {
        status: 401,
        code: 'UNAUTHENTICATED',
      }),
    );
    const {probe, tree} = await renderSignedIn();

    expect(probe.accountCheck).toBe('checking');
    expect(mockSignOutUser).toHaveBeenCalled();
    act(() => tree.unmount());
  });

  test('a plain 401 with no error code also signs out', async () => {
    mockCreateBackendSession.mockRejectedValue(
      Object.assign(new Error('Not authenticated'), {status: 401}),
    );
    const {tree} = await renderSignedIn();

    expect(mockSignOutUser).toHaveBeenCalled();
    act(() => tree.unmount());
  });
});
