import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  getCurrentUser,
  isNewUser,
  signOutUser,
  subscribeToAuthChanges,
} from '../services/authService';
import {
  getUserProfile,
  profileFieldsFromUser,
  removeUserProfile,
  saveUserProfile,
} from '../services/userProfileService';
import {
  createBackendSession,
  deleteMe,
  getMe,
  splitFullName,
  updateMe,
} from '../services/api/sessionService';
import {getOnboardingStatus} from '../services/api/onboardingService';
import {unregisterFcmDevice} from '../services/deviceTokenService';

import {Alert} from 'react-native';

const AuthContext = createContext(null);

// 403 from the auth endpoints: the account exists but is inactive.
const isAccountInactive = error => error?.status === 403;

const isSessionRejected = error =>
  (error?.status === 401 && error?.code === 'UNAUTHENTICATED') ||
  isAccountInactive(error) ||
  error?.code === 'auth/user-disabled' ||
  error?.code === 'auth/user-not-found' ||
  error?.code === 'auth/user-token-expired';

let signingOutForRejection = false;
const signOutRejectedSession = async error => {
  if (signingOutForRejection) {
    return;
  }
  signingOutForRejection = true;
  try {
    try {
      await unregisterFcmDevice();
    } catch (cleanupError) {
      if (__DEV__) {
        console.warn(
          `[FCM] Device unregister failed (${
            cleanupError?.status ?? cleanupError?.code ?? 'unknown'
          }).`,
        );
      }
    }
    await signOutUser();
    if (isAccountInactive(error)) {
      Alert.alert(
        'Account inactive',
        error?.message ||
          'Your account is inactive. Please contact support for help.',
      );
      return;
    }
    Alert.alert(
      'Please sign in again',
      error?.status === 401 && error?.message
        ? error.message
        : 'This account is no longer available. Please sign in again.',
    );
  } catch {
    // Already signed out.
  } finally {
    signingOutForRejection = false;
  }
};

// Keeps the signed-in Firebase user and their profile. Firebase restores the
// session on app start, so `initializing` is true until that check finishes.
export const AuthProvider = ({children}) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [initializing, setInitializing] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  // The backend's user record from POST /auth/session (null until loaded or
  // if the backend could not be reached).
  const [backendUser, setBackendUser] = useState(null);
  const [backendError, setBackendError] = useState(null);
  const [onboardingStatus, setOnboardingStatus] = useState(null);
  const [onboardingError, setOnboardingError] = useState(null);
  const [signupInProgress, setSignupInProgress] = useState(false);
  // Held during phone password recovery. The recovery flow signs in briefly
  // to prove phone ownership and set the new password; that sign-in must not
  // open the app, create a backend session or skip the password step.
  const passwordRecoveryRef = useRef(false);

  useEffect(
    () =>
      subscribeToAuthChanges(nextUser => {
        if (nextUser && passwordRecoveryRef.current) {
          setInitializing(false);
          return;
        }
        setUser(nextUser);
        if (!nextUser) {
          setSignupInProgress(false);
        }
        setInitializing(false);
      }),
    [],
  );

  const uid = user?.uid;

  useEffect(() => {
    if (!uid) {
      setProfile(null);
      setProfileLoading(false);
      setBackendUser(null);
      setBackendError(null);
      setOnboardingStatus(null);
      setOnboardingError(null);
      return undefined;
    }

    let cancelled = false;
    setProfileLoading(true);
    (async () => {
      const firebaseUser = getCurrentUser() || user;
      let stored = null;
      try {
        stored = await getUserProfile(uid);
        const fields = profileFieldsFromUser(firebaseUser);
        stored = await saveUserProfile(uid, {
          ...fields,
          name: fields.name || stored?.name || '',
          // Brand-new accounts go through onboarding; returning users
          // (including on a new device) go straight to Home.
          onboardingCompleted:
            stored?.onboardingCompleted ?? !isNewUser(firebaseUser),
          lastLoginAt: Date.now(),
        });
      } catch {
        stored = stored || {
          uid,
          ...profileFieldsFromUser(firebaseUser),
          onboardingCompleted: !isNewUser(firebaseUser),
        };
      }
      if (!cancelled) {
        setProfile(stored);
        setProfileLoading(false);
      }
    })();

    // Register / load the user on the backend. Runs alongside the profile
    // load and never blocks navigation if the backend is unavailable.
    setBackendUser(null);
    setBackendError(null);
    setOnboardingStatus(null);
    setOnboardingError(null);
    createBackendSession()
      .then(async sessionUser => {
        if (!cancelled) {
          setBackendUser(sessionUser);
        }
        try {
          const status = await getOnboardingStatus();
          if (!cancelled) {
            setOnboardingStatus(status);
            setOnboardingError(null);
          }
        } catch (error) {
          if (!cancelled) {
            setOnboardingError(error);
            if (isSessionRejected(error)) {
              signOutRejectedSession(error);
            }
            if (__DEV__) {
              console.log(
                `GET /onboarding/status failed (${error?.status ?? '?'}):`,
                error?.message,
              );
            }
          }
        }
      })
      .catch(error => {
        if (!cancelled) {
          setBackendError(error);
          if (isSessionRejected(error)) {
            signOutRejectedSession(error);
          }
          if (__DEV__) {
            console.log(
              `POST /auth/session failed (${error?.status ?? '?'}):`,
              error?.message,
            );
          }
        }
      }); 

    return () => {
      cancelled = true;
    };
    // Only reload when the signed-in account changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid]);

  // POST /auth/session fills an empty name from the sign-in, but at email
  // sign-up the session can start before Firebase has saved the name. When
  // the backend still has no first_name and the sign-in now has one, save it
  // with PATCH /auth/me. Names already set are never changed.
  const backendFirstName = backendUser?.first_name?.trim() || '';
  const signInName = user?.displayName?.trim() || '';
  useEffect(() => {
    if (!backendUser || backendFirstName || !signInName) {
      return;
    }
    let cancelled = false;
    updateMe(splitFullName(signInName))
      .then(updated => {
        if (!cancelled) {
          setBackendUser(updated);
        }
      })
      .catch(error => {
        if (__DEV__) {
          console.log(
            `PATCH /auth/me (name from sign-in) failed (${error?.status ?? '?'}):`,
            error?.message,
          );
        }
        if (!cancelled && isSessionRejected(error)) {
          signOutRejectedSession(error);
        }
      });
    return () => {
      cancelled = true;
    };
    // Re-check only when the loaded record's name or the sign-in name changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Boolean(backendUser), backendFirstName, signInName]);

  // No first name on the backend and none to fill it from: the profile
  // setup screen asks for it (PATCH /auth/me). Not during email sign-up,
  // which sets the name itself.
  const needsProfileName =
    Boolean(backendUser) && !backendFirstName && !signInName && !signupInProgress;

  // Call after changing the Firebase user (e.g. display name) so screens
  // reading `user` re-render with the new values.
  const refreshUser = useCallback(async () => {
    const current = getCurrentUser();
    if (!current) {
      return;
    }
    setUser(current);
    const updated = await saveUserProfile(
      current.uid,
      {name: current.displayName || ''},
    );
    setProfile(updated);
  }, []);

  const markOnboardingComplete = useCallback(async () => {
    const current = getCurrentUser();
    if (!current) {
      return;
    }
    const updated = await saveUserProfile(current.uid, {
      onboardingCompleted: true,
    });
    setProfile(updated);
    setSignupInProgress(false);
  }, []);

  const beginSignup = useCallback(() => setSignupInProgress(true), []);

  // Call before the recovery sign-in, and end it only after signing out.
  const beginPasswordRecovery = useCallback(() => {
    passwordRecoveryRef.current = true;
  }, []);
  const endPasswordRecovery = useCallback(() => {
    passwordRecoveryRef.current = false;
  }, []);
  const cancelSignup = useCallback(() => setSignupInProgress(false), []);

  // Re-run POST /auth/session, e.g. from a "Retry" button.
  const refreshBackendSession = useCallback(async () => {
    setBackendError(null);
    try {
      const sessionUser = await createBackendSession();
      setBackendUser(sessionUser);
      return sessionUser;
    } catch (error) {
      setBackendError(error);
      throw error;
    }
  }, []);

  const refreshOnboardingStatus = useCallback(async () => {
    try {
      const status = await getOnboardingStatus();
      setOnboardingStatus(status);
      setOnboardingError(null);
      return status;
    } catch (error) {
      setOnboardingError(error);
      if (isSessionRejected(error)) {
        signOutRejectedSession(error);
      }
      throw error;
    }
  }, []);

  // "Try again" on the account check screen: POST /auth/session, then
  // GET /onboarding/status. The Firebase sign-in is kept whatever happens,
  // except 401/403, which sign out as the API asks.
  const retryAccountCheck = useCallback(async () => {
    setBackendError(null);
    setOnboardingError(null);
    let sessionUser;
    try {
      sessionUser = await createBackendSession();
      setBackendUser(sessionUser);
    } catch (error) {
      setBackendError(error);
      if (isSessionRejected(error)) {
        signOutRejectedSession(error);
      }
      return;
    }
    try {
      setOnboardingStatus(await getOnboardingStatus());
    } catch (error) {
      setOnboardingError(error);
      if (isSessionRejected(error)) {
        signOutRejectedSession(error);
      }
    }
  }, []);

  // Remember on this device when the BACKEND says onboarding is complete (and
  // forget it if the backend says it is not). Only this flag lets a user into
  // Home while the backend cannot be reached; a Firebase account alone never
  // does.
  const backendOnboardingCompleted = onboardingStatus?.completed;
  const verifiedOnThisDevice = profile?.backendOnboardingCompleted === true;
  useEffect(() => {
    if (
      !uid ||
      profile?.uid !== uid ||
      typeof backendOnboardingCompleted !== 'boolean' ||
      backendOnboardingCompleted === verifiedOnThisDevice
    ) {
      return;
    }
    saveUserProfile(uid, {backendOnboardingCompleted})
      .then(updated =>
        setProfile(current => (current?.uid === uid ? updated : current)),
      )
      .catch(() => {});
  }, [uid, profile?.uid, backendOnboardingCompleted, verifiedOnThisDevice]);

  // What the navigator should do before showing signed-in screens:
  //   checking: POST /auth/session + GET /onboarding/status still running
  //   ready:    the backend answered (Home or onboarding decided from it)
  //   offline:  the backend failed, but it confirmed onboarding earlier on
  //             this device, so Home is allowed
  //   error:    the backend failed and onboarding was never confirmed
  const accountCheckError = onboardingStatus
    ? null
    : backendError || onboardingError;
  const accountCheck = onboardingStatus
    ? 'ready'
    : !accountCheckError || isSessionRejected(accountCheckError)
    ? 'checking'
    : verifiedOnThisDevice
    ? 'offline'
    : 'error';

  // GET /auth/me — reloads the profile, e.g. each time the Profile screen
  // opens, so edits made elsewhere show up.
  const reloadBackendUser = useCallback(async () => {
    try {
      const me = await getMe();
      setBackendUser(me);
      setBackendError(null);
      return me;
    } catch (error) {
      setBackendError(error);
      if (isSessionRejected(error)) {
        signOutRejectedSession(error);
      }
      throw error;
    }
  }, []);

  // PATCH /auth/me with only the changed fields; keeps `backendUser` in sync.
  // Errors (e.g. 422 with field details) are rethrown for the screen.
  const updateBackendUser = useCallback(async fields => {
    let updated;
    try {
      updated = await updateMe(fields);
    } catch (error) {
      // Token refresh already retried once in apiRequest; a second 401 means
      // the backend no longer accepts this sign-in.
      if (isSessionRejected(error)) {
        signOutRejectedSession(error);
      }
      throw error;
    }
    setBackendUser(updated);
    setBackendError(null);
    return updated;
  }, []);

  const logout = useCallback(async () => {
    await unregisterFcmDevice();
    await signOutUser();
  }, []);

  // DELETE /auth/me. On 202 the backend has disabled the sign-in and erased
  // the profile, so the app only clears this device and signs out of Firebase
  // (which returns to the sign-in screen). If the request fails nothing was
  // deleted and the user stays signed in; the error is rethrown for the
  // screen to show (503: ask the user to try again).
  // `clearLocalData` lets the caller wipe other on-device data (health logs).
  const deleteAccount = useCallback(async ({clearLocalData} = {}) => {
    const current = getCurrentUser();
    try {
      await unregisterFcmDevice();
      await deleteMe();
    } catch (error) {
      if (error?.status === 503) {
        error.message =
          'Your account was not deleted because the service is busy. Nothing was removed. Please try again.';
      }
      // The backend no longer accepts this session (e.g. the account was
      // already deleted or disabled). Retrying can never work, so sign out
      // and send the user to sign-in. Local data is kept: we can't be sure
      // the account was deleted.
      if (isSessionRejected(error)) {
        error.sessionEnded = true;
        await signOutRejectedSession(error);
      }
      throw error;
    }
    let cleanupError = null;
    try {
      await clearLocalData?.();
      if (current) {
        await removeUserProfile(current.uid);
      }
    } catch (error) {
      cleanupError = error;
    }
    let signOutError = null;
    try {
      await signOutUser();
    } catch (error) {
      signOutError = error;
    }
    if (cleanupError || signOutError) {
      const error = new Error(
        signOutError
          ? 'Your account was deleted, but this device could not sign out automatically. Close and reopen the app.'
          : 'Your account was deleted, but some personal data could not be removed from this device.',
      );
      error.accountDeleted = true;
      throw error;
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      profile,
      signupInProgress,
      beginSignup,
      cancelSignup,
      beginPasswordRecovery,
      endPasswordRecovery,
     
        initializing:
        initializing ||
        (Boolean(user) && (profileLoading || profile?.uid !== user.uid)),
      isAuthenticated: Boolean(user),
      backendUser,
      backendError,
      accountCheck,
      accountCheckError,
      retryAccountCheck,
      needsProfileName,
      onboardingStatus,
      onboardingError,
      refreshBackendSession,
      refreshOnboardingStatus,
      reloadBackendUser,
      updateBackendUser,
      refreshUser,
      markOnboardingComplete,
      logout,
      deleteAccount,
    }),
    [
      accountCheck,
      accountCheckError,
      retryAccountCheck,
      needsProfileName,
      user,
      profile,
      signupInProgress,
      beginSignup,
      cancelSignup,
      beginPasswordRecovery,
      endPasswordRecovery,
      initializing,
      profileLoading,
      backendUser,
      backendError,
      onboardingStatus,
      onboardingError,
      refreshBackendSession,
      refreshOnboardingStatus,
      reloadBackendUser,
      updateBackendUser,
      refreshUser,
      markOnboardingComplete,
      logout,
      deleteAccount,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider.');
  }
  return context;
};
