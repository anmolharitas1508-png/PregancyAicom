import React from 'react';
import ReactTestRenderer, {act} from 'react-test-renderer';
import {AuthProvider, useAuth} from './AuthContext';

const mockDeleteMe = jest.fn();
const mockGetCurrentUser = jest.fn();
const mockRemoveUserProfile = jest.fn();
const mockSignOutUser = jest.fn();
const mockDeleteFirebaseUser = jest.fn();
const mockUnregisterFcmDevice = jest.fn();

jest.mock('../services/authService', () => ({
  getLastSignIn: () => null,
  subscribeToSignIns: () => () => {},
  deleteFirebaseUser: (...args) => mockDeleteFirebaseUser(...args),
  getCurrentUser: () => mockGetCurrentUser(),
  isNewUser: () => false,
  signOutUser: (...args) => mockSignOutUser(...args),
  subscribeToAuthChanges: listener => {
    listener(null);
    return jest.fn();
  },
}));
jest.mock('../services/deviceTokenService', () => ({
  unregisterFcmDevice: (...args) => mockUnregisterFcmDevice(...args),
}));
jest.mock('../services/userProfileService', () => ({
  getUserProfile: jest.fn(),
  profileFieldsFromUser: jest.fn(),
  removeUserProfile: (...args) => mockRemoveUserProfile(...args),
  saveUserProfile: jest.fn(),
}));
jest.mock('../services/api/sessionService', () => ({
  createBackendSession: jest.fn(),
  deleteMe: (...args) => mockDeleteMe(...args),
  getMe: jest.fn(),
  splitFullName: jest.fn(),
  updateMe: jest.fn(),
}));

const renderAuth = () => {
  let auth;
  const Probe = () => {
    auth = useAuth();
    return null;
  };
  let tree;
  act(() => {
    tree = ReactTestRenderer.create(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );
  });
  return {auth, tree};
};

describe('AuthProvider account deletion', () => {
  beforeEach(() => {
    mockDeleteMe.mockReset();
    mockGetCurrentUser.mockReset().mockReturnValue({uid: 'user-1'});
    mockRemoveUserProfile.mockReset().mockResolvedValue();
    mockSignOutUser.mockReset().mockResolvedValue();
    mockDeleteFirebaseUser.mockReset().mockResolvedValue();
    mockUnregisterFcmDevice.mockReset().mockResolvedValue();
  });

  test('on 202 clears this device and signs out without deleting the Firebase user', async () => {
    const calls = [];
    mockUnregisterFcmDevice.mockImplementation(async () =>
      calls.push('unregister'),
    );
    mockDeleteMe.mockImplementation(async () => {
      calls.push('delete-account');
      return {status: 'accepted'};
    });
    const clearLocalData = jest.fn().mockResolvedValue();
    const {auth, tree} = renderAuth();

    await act(async () => {
      await auth.deleteAccount({clearLocalData});
    });

    expect(clearLocalData).toHaveBeenCalled();
    expect(mockRemoveUserProfile).toHaveBeenCalledWith('user-1');
    expect(mockUnregisterFcmDevice).toHaveBeenCalled();
    expect(calls).toEqual(['unregister', 'delete-account']);
    expect(mockSignOutUser).toHaveBeenCalled();
    // The backend disables the sign-in; the app only signs out.
    expect(mockDeleteFirebaseUser).not.toHaveBeenCalled();
    act(() => tree.unmount());
  });

  test('unregisters the FCM device before signing out', async () => {
    const calls = [];
    mockUnregisterFcmDevice.mockImplementation(async () => calls.push('unregister'));
    mockSignOutUser.mockImplementation(async () => calls.push('sign-out'));
    const {auth, tree} = renderAuth();

    await act(async () => {
      await auth.logout();
    });

    expect(calls).toEqual(['unregister', 'sign-out']);
    act(() => tree.unmount());
  });

  test('signs out and reports a local cleanup failure after backend deletion', async () => {
    mockDeleteMe.mockResolvedValue({status: 'accepted'});
    mockRemoveUserProfile.mockRejectedValue(new Error('Storage unavailable'));
    const clearLocalData = jest.fn().mockResolvedValue();
    const {auth, tree} = renderAuth();
    let deletionError;

    await act(async () => {
      try {
        await auth.deleteAccount({clearLocalData});
      } catch (error) {
        deletionError = error;
      }
    });

    expect(mockDeleteMe).toHaveBeenCalled();
    expect(clearLocalData).toHaveBeenCalled();
    expect(mockSignOutUser).toHaveBeenCalled();
    expect(deletionError.accountDeleted).toBe(true);
    expect(deletionError.message).toMatch(/could not be removed from this device/i);
    act(() => tree.unmount());
  });

  test('does not clear local data or sign out when the backend returns 503', async () => {
    mockDeleteMe.mockRejectedValue(Object.assign(new Error('Service unavailable'), {status: 503}));
    const clearLocalData = jest.fn();
    const {auth, tree} = renderAuth();
    let deletionError;

    await act(async () => {
      try {
        await auth.deleteAccount({clearLocalData});
      } catch (error) {
        deletionError = error;
      }
    });

    expect(deletionError.status).toBe(503);
    expect(deletionError.message).toMatch(/nothing was removed.*try again/i);
    expect(clearLocalData).not.toHaveBeenCalled();
    expect(mockRemoveUserProfile).not.toHaveBeenCalled();
    expect(mockSignOutUser).not.toHaveBeenCalled();
    act(() => tree.unmount());
  });
});
