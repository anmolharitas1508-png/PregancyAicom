import {getApps} from '@react-native-firebase/app';
import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  deleteUser,
  getAdditionalUserInfo,
  getAuth,
  getIdToken,
  GoogleAuthProvider,
  linkWithCredential,
  onAuthStateChanged,
  PhoneAuthProvider,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPhoneNumber,
  reauthenticateWithCredential,
  signOut,
  updatePassword,
  updateProfile,
  verifyBeforeUpdateEmail,
  verifyPhoneNumber,
} from '@react-native-firebase/auth';
import {saveUserProfile} from './userProfileService';
import {
  GoogleSignin,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
} from '@react-native-google-signin/google-signin';

// The "Web client" OAuth ID (client_type 3) from google-services.json /
// Firebase Console → Authentication → Google → Web SDK configuration.
// Firebase needs an ID token issued for this client.
const GOOGLE_WEB_CLIENT_ID =
  '124217721289-d3tt1na3ge86jgfcrpms697bkne5kns8.apps.googleusercontent.com';

let googleConfigured = false;
const configureGoogleSignIn = () => {
  if (!googleConfigured) {
    GoogleSignin.configure({webClientId: GOOGLE_WEB_CLIENT_ID});
    googleConfigured = true;
  }
};

const NEW_USER_WINDOW_MS = 60 * 1000;

const notConfiguredError = () =>
  Object.assign(
    new Error(
      'Firebase is not configured. Add android/app/google-services.json and rebuild the app.',
    ),
    {code: 'auth/firebase-not-configured'},
  );

export const isFirebaseConfigured = () => getApps().length > 0;

const getConfiguredAuth = () => {
  if (!isFirebaseConfigured()) {
    throw notConfiguredError();
  }
  return getAuth();
};

export const getCurrentUser = () =>
  isFirebaseConfigured() ? getAuth().currentUser : null;

export const subscribeToAuthChanges = listener => {
  if (!isFirebaseConfigured()) {
    listener(null);
    return () => {};
  }
  return onAuthStateChanged(getAuth(), listener);
};

// ---------- Was the latest sign-in a brand-new account? ----------
//
// Set from Firebase additionalUserInfo.isNewUser when a sign-in finishes
// (signup: always true; email login: always false). Firebase reports the
// signed-in user before the sign-in call returns, so listeners are told
// when the answer is known.
let lastSignIn = null;
const signInListeners = new Set();

const recordSignIn = (result, fallbackIsNew) => {
  const uid = result?.user?.uid;
  if (!uid) {
    return result;
  }
  const info = getAdditionalUserInfo(result);
  lastSignIn = {
    uid,
    isNewUser:
      typeof info?.isNewUser === 'boolean' ? info.isNewUser : fallbackIsNew,
  };
  signInListeners.forEach(listener => listener(lastSignIn));
  return result;
};

export const getLastSignIn = () => lastSignIn;

export const subscribeToSignIns = listener => {
  signInListeners.add(listener);
  return () => signInListeners.delete(listener);
};

export const signUpWithEmail = async ({name, email, password}) => {
  const credential = await createUserWithEmailAndPassword(
    getConfiguredAuth(),
    email.trim(),
    password,
  );
  recordSignIn(credential, true);
  if (name?.trim()) {
    await updateProfile(credential.user, {displayName: name.trim()});
  }
  // The account exists now; a failed send must not undo the signup.
  // VerifyEmailScreen shows the failure and offers "Resend".
  try {
    await sendVerificationEmail();
  } catch {
    // Recorded by sendVerificationEmail for the screen.
  }
  return credential;
};

// ---------- Email verification ----------
//
// The last verification email sent from this device, so VerifyEmailScreen
// knows whether the signup email went out (and when, for the resend
// cooldown) even though it opens before signUpWithEmail returns.
let lastVerificationEmail = null;
const verificationEmailListeners = new Set();

const recordVerificationEmail = record => {
  lastVerificationEmail = record;
  verificationEmailListeners.forEach(listener => listener(record));
};

export const getLastVerificationEmail = () => lastVerificationEmail;

export const subscribeToVerificationEmails = listener => {
  verificationEmailListeners.add(listener);
  return () => verificationEmailListeners.delete(listener);
};

const requireCurrentUser = () => {
  const current = getConfiguredAuth().currentUser;
  if (!current) {
    throw Object.assign(
      new Error('Your session has expired. Please sign in again.'),
      {code: 'auth/no-current-user'},
    );
  }
  return current;
};

// Sends Firebase's verification link to the signed-in user's email. The send
// time is also saved with the profile so the 60-second resend cooldown
// survives an app restart.
export const sendVerificationEmail = async () => {
  const current = requireCurrentUser();
  try {
    await sendEmailVerification(current);
  } catch (error) {
    recordVerificationEmail({uid: current.uid, sentAt: null, error});
    throw error;
  }
  const sentAt = Date.now();
  recordVerificationEmail({uid: current.uid, sentAt, error: null});
  try {
    await saveUserProfile(current.uid, {verificationEmailSentAt: sentAt});
  } catch {
    // The cooldown still applies in memory for this session.
  }
  return sentAt;
};

// Asks Firebase for the latest account state (a restored session or the
// signed-in object may still say "not verified"). When the email is now
// verified, the ID token is refreshed too, so the backend receives a token
// whose `email_verified` claim is true.
export const reloadEmailVerification = async () => {
  const auth = getConfiguredAuth();
  await reload(requireCurrentUser());
  const fresh = auth.currentUser;
  if (fresh?.emailVerified) {
    await getIdToken(fresh, true);
  }
  return fresh;
};

// "Change email" before verifying: Firebase emails a link to the new
// address and switches the account's email only after that link is opened,
// so the same account is kept and no second account is created.
export const changeEmailBeforeVerification = async newEmail => {
  await verifyBeforeUpdateEmail(requireCurrentUser(), newEmail.trim());
};

export const signInWithEmail = async ({email, password}) => {
  const credential = await signInWithEmailAndPassword(
    getConfiguredAuth(),
    email.trim(),
    password,
  );
  // Logging in with a password is never a new account.
  lastSignIn = credential?.user?.uid
    ? {uid: credential.user.uid, isNewUser: false}
    : lastSignIn;
  signInListeners.forEach(listener => listener(lastSignIn));
  return credential;
};

export const sendPasswordReset = email =>
  sendPasswordResetEmail(getConfiguredAuth(), email.trim());

export const reauthenticateWithPassword = async password => {
  const auth = getConfiguredAuth();
  const current = auth.currentUser;
  if (!current) {
    throw Object.assign(new Error('Your session has expired. Please sign in again.'), {
      code: 'auth/no-current-user',
    });
  }
  if (!current.email) {
    throw Object.assign(new Error('Please sign in again before deleting this account.'), {
      code: 'auth/requires-recent-login',
    });
  }
  const credential = EmailAuthProvider.credential(current.email, password);
  await reauthenticateWithCredential(current, credential);
  return current;
};

export const reauthenticateWithGoogle = async () => {
  await signInWithGoogle();
  return getCurrentUser();
};

export const deleteFirebaseUser = async () => {
  const auth = getConfiguredAuth();
  const current = auth.currentUser;
  if (!current) {
    throw Object.assign(new Error('Your session has expired. Please sign in again.'), {
      code: 'auth/no-current-user',
    });
  }
  await deleteUser(current);
};

export const sendPhoneOtp = phoneNumber =>
  signInWithPhoneNumber(getConfiguredAuth(), phoneNumber);

export const confirmPhoneOtp = async (confirmation, code) =>
  recordSignIn(await confirmation.confirm(code), false);

// ---------- Phone verification without signing in ----------
//
// Sends an SMS code and resolves with {verificationId, autoCode}. Unlike
// sendPhoneOtp this does NOT sign anyone in, so it is safe to use while a user
// is signed in (to link a phone) and for password recovery. `autoCode` is set
// when Android reads the SMS by itself; `onAutoVerified` gets a later
// auto-read. The OTP is never stored.
export const requestPhoneVerification = (
  phoneNumber,
  {forceResend = false, onAutoVerified} = {},
) =>
  new Promise((resolve, reject) => {
    let settled = false;
    const listener = verifyPhoneNumber(
      getConfiguredAuth(),
      phoneNumber,
      forceResend,
    );
    listener.on(
      'state_changed',
      snapshot => {
        if (snapshot.state === 'error') {
          if (!settled) {
            settled = true;
            reject(snapshot.error);
          }
          return;
        }
        if (snapshot.state === 'verified') {
          if (!settled) {
            settled = true;
            resolve({
              verificationId: snapshot.verificationId,
              autoCode: snapshot.code || null,
            });
          } else {
            onAutoVerified?.(snapshot.code || null);
          }
          return;
        }
        if (snapshot.state === 'sent' && !settled) {
          settled = true;
          resolve({verificationId: snapshot.verificationId, autoCode: null});
        }
      },
      error => {
        if (!settled) {
          settled = true;
          reject(error);
        }
      },
    );
  });

const phoneCredential = (verificationId, code) =>
  PhoneAuthProvider.credential(verificationId, code);

const hasPasswordSignIn = user =>
  Boolean(
    user?.providerData?.some(provider => provider.providerId === 'password'),
  );

// Links a verified phone number to the signed-in account. Afterwards the
// same account can sign in with that phone, which is what makes phone
// password recovery possible. Firebase checks the code before linking.
export const linkPhoneToCurrentUser = async (verificationId, code) => {
  const current = getConfiguredAuth().currentUser;
  if (!current) {
    throw Object.assign(
      new Error('Your session has expired. Please sign in again.'),
      {code: 'auth/no-current-user'},
    );
  }
  await linkWithCredential(current, phoneCredential(verificationId, code));
  await reload(current);
  return getConfiguredAuth().currentUser;
};

// One neutral message for every "no password account for this number"
// case, so recovery never reveals which numbers are registered.
export const RECOVERY_UNAVAILABLE_MESSAGE =
  'We could not reset a password with this mobile number. If you signed up with email, use the Email option, or sign in with this number using OTP.';

// Password recovery, step 1: proves ownership of the phone by signing in
// with the SMS code. Recovery continues ONLY when that phone is already
// linked to an account that has an email/password sign-in. Otherwise the
// app signs out again, and a Firebase account created just now for an
// unregistered number is deleted, so an arbitrary number never gets access.
// The caller must hold AuthContext's recovery lock (beginPasswordRecovery)
// so this temporary sign-in does not open the app.
export const signInForPasswordRecovery = async (verificationId, code) => {
  const auth = getConfiguredAuth();
  const result = await signInWithCredential(
    auth,
    phoneCredential(verificationId, code),
  );
  const createdNow = getAdditionalUserInfo(result)?.isNewUser === true;
  if (createdNow || !hasPasswordSignIn(result.user)) {
    if (createdNow) {
      try {
        await deleteUser(result.user);
      } catch {
        // Fall through to sign out.
      }
    }
    try {
      await signOut(auth);
    } catch {
      // Already signed out.
    }
    throw Object.assign(new Error(RECOVERY_UNAVAILABLE_MESSAGE), {
      code: 'auth/recovery-unavailable',
    });
  }
  return result.user;
};

// Password recovery, step 2: sets the new password on the account signed
// in by signInForPasswordRecovery (a fresh sign-in, so Firebase allows it),
// then signs out so the user logs in again with the new password.
export const completePasswordRecovery = async newPassword => {
  const auth = getConfiguredAuth();
  const current = auth.currentUser;
  if (!current || !hasPasswordSignIn(current)) {
    throw Object.assign(
      new Error('Your verification has expired. Please verify your number again.'),
      {code: 'auth/recovery-expired'},
    );
  }
  await updatePassword(current, newPassword);
  await signOut(auth);
};

// Ends an unfinished recovery (user went back): signs the temporary session
// out without changing anything.
export const cancelPasswordRecovery = async () => {
  try {
    if (isFirebaseConfigured() && getAuth().currentUser) {
      await signOut(getAuth());
    }
  } catch {
    // Already signed out.
  }
};

export const updateDisplayName = async displayName => {
  const user = getCurrentUser();
  if (!user) {
    throw Object.assign(
      new Error('Your session has expired. Please sign in again.'),
      {code: 'auth/no-current-user'},
    );
  }
  await updateProfile(user, {displayName: displayName.trim()});
  return user;
};

export const signInWithGoogle = async () => {
  const auth = getConfiguredAuth();
  configureGoogleSignIn();
  await GoogleSignin.hasPlayServices({showPlayServicesUpdateDialog: true});

  // Sign out of the previous Google session first so the account picker is
  // always shown and the user can pick a different Gmail.
  try {
    await GoogleSignin.signOut();
  } catch {
    // Not signed in to Google yet.
  }

  const response = await GoogleSignin.signIn();
  if (!isSuccessResponse(response)) {
    return null; // Picker closed.
  }

  const {idToken} = response.data;
  if (!idToken) {
    throw Object.assign(new Error('Google did not return an ID token.'), {
      code: 'auth/google-no-id-token',
    });
  }
  return recordSignIn(
    await signInWithCredential(auth, GoogleAuthProvider.credential(idToken)),
    false,
  );
};

export const signOutUser = async () => {
  if (isFirebaseConfigured() && getAuth().currentUser) {
    await signOut(getAuth());
  }
  // Also end the Google session so the next "Continue with Google" shows the
  // account picker again.
  try {
    configureGoogleSignIn();
    await GoogleSignin.signOut();
  } catch {
    // Not signed in with Google.
  }
};

// Messages for errors thrown by signInWithGoogle.
export const getGoogleSignInErrorMessage = error => {
  if (isErrorWithCode(error)) {
    switch (error.code) {
      case statusCodes.SIGN_IN_CANCELLED:
        return '';
      case statusCodes.IN_PROGRESS:
        return 'Google sign-in is already in progress.';
      case statusCodes.PLAY_SERVICES_NOT_AVAILABLE:
        return 'Google Play Services is not available or needs an update on this device.';
      case '10':
      case 10:
        // DEVELOPER_ERROR: SHA-1 / package / web client ID mismatch.
        return 'Google sign-in is not set up for this app build yet. Add the app’s SHA-1 fingerprint in the Firebase Console.';
      case '7':
      case 7:
        return 'Network error. Check your internet connection and try again.';
    }
  }
  if (error?.code === 'auth/account-exists-with-different-credential') {
    return 'This email is already registered with another sign-in method. Log in with your email and password.';
  }
  return getAuthErrorMessage(
    error,
    'Could not sign in with Google. Please try again.',
  );
};

export const isNewUser = (user, credential) => {
  const info = credential ? getAdditionalUserInfo(credential) : null;
  if (typeof info?.isNewUser === 'boolean') {
    return info.isNewUser;
  }
  const created = new Date(user?.metadata?.creationTime ?? NaN).getTime();
  const signedIn = new Date(user?.metadata?.lastSignInTime ?? NaN).getTime();
  if (Number.isNaN(created) || Number.isNaN(signedIn)) {
    return false;
  }
  return Math.abs(signedIn - created) < NEW_USER_WINDOW_MS;
};



export const getAuthErrorMessage = (error, fallback) => {
  switch (error?.code) {
    case 'auth/firebase-not-configured':
    case 'auth/no-current-user':
      return error.message;
    case 'auth/invalid-email':
      return 'Enter a valid email address.';
    case 'auth/missing-email':
      return 'Enter your email address.';
    case 'auth/email-already-in-use':
      return 'An account already exists with this email. Log in instead.';
    case 'auth/weak-password':
      return 'Choose a stronger password (at least 8 characters with letters and numbers).';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
    case 'auth/invalid-login-credentials':
      return 'Incorrect email or password.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Contact support for help.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes and try again.';
    case 'auth/network-request-failed':
      return 'Network error. Check your internet connection and try again.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled in the Firebase Console.';
    case 'auth/requires-recent-login':
    case 'auth/recovery-expired':
      return 'Your verification has expired. Please verify your number again.';
    case 'auth/recovery-unavailable':
      return error.message;
    default:
      return fallback || 'Something went wrong. Please try again.';
  }
};
