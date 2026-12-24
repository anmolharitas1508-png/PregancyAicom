// Password recovery rules (email + mobile number). Firebase is mocked; these
// tests check what the app does with each Firebase answer.
import {
  getAdditionalUserInfo,
  getAuth,
  deleteUser,
  sendPasswordResetEmail,
  signInWithCredential,
  signOut,
  updatePassword,
  verifyPhoneNumber,
} from '@react-native-firebase/auth';
import {getApps} from '@react-native-firebase/app';
import {
  cancelPasswordRecovery,
  completePasswordRecovery,
  getAuthErrorMessage,
  linkPhoneToCurrentUser,
  RECOVERY_UNAVAILABLE_MESSAGE,
  requestPhoneVerification,
  sendPasswordReset,
  signInForPasswordRecovery,
} from './authService';
import {getPasswordStrength, validateNewPassword} from '../utils/validation';
import {getPhoneAuthErrorMessage, validatePhoneNumber} from '../utils/phoneNumbers';

jest.mock('@react-native-firebase/auth', () => ({
  getAuth: jest.fn(),
  getAdditionalUserInfo: jest.fn(),
  deleteUser: jest.fn(() => Promise.resolve()),
  linkWithCredential: jest.fn(() => Promise.resolve()),
  reload: jest.fn(() => Promise.resolve()),
  onAuthStateChanged: jest.fn(),
  sendPasswordResetEmail: jest.fn(() => Promise.resolve()),
  signInWithCredential: jest.fn(),
  signOut: jest.fn(() => Promise.resolve()),
  updatePassword: jest.fn(() => Promise.resolve()),
  verifyPhoneNumber: jest.fn(),
  PhoneAuthProvider: {
    credential: (verificationId, code) => ({verificationId, code}),
  },
  GoogleAuthProvider: {credential: jest.fn()},
  EmailAuthProvider: {credential: jest.fn()},
}));

const auth = {currentUser: null};
const passwordAccount = {
  uid: 'email-user',
  phoneNumber: '+919876543210',
  providerData: [{providerId: 'password'}, {providerId: 'phone'}],
};
const phoneOnlyAccount = {
  uid: 'phone-user',
  providerData: [{providerId: 'phone'}],
};

// A fake verifyPhoneNumber listener that emits the given snapshots.
const phoneListener = snapshots => ({
  on: (_event, observer) => {
    snapshots.forEach(snapshot => observer(snapshot));
  },
});

beforeEach(() => {
  jest.clearAllMocks();
  getApps.mockReturnValue([{}]);
  getAuth.mockReturnValue(auth);
  auth.currentUser = null;
  getAdditionalUserInfo.mockReturnValue({isNewUser: false});
});

describe('1. reset through the registered email', () => {
  test('sends the Firebase reset email to the trimmed address', async () => {
    await sendPasswordReset('  mom@example.com ');
    expect(sendPasswordResetEmail).toHaveBeenCalledWith(auth, 'mom@example.com');
  });
});

describe('2. reset through the registered mobile number', () => {
  test('sends the SMS without signing in', async () => {
    verifyPhoneNumber.mockReturnValue(
      phoneListener([{state: 'sent', verificationId: 'v1', code: null}]),
    );
    await expect(requestPhoneVerification('+919876543210')).resolves.toEqual({
      verificationId: 'v1',
      autoCode: null,
    });
    expect(signInWithCredential).not.toHaveBeenCalled();
  });

  test('a linked email/password account can set a new password', async () => {
    signInWithCredential.mockImplementation(async () => {
      auth.currentUser = passwordAccount;
      return {user: passwordAccount};
    });

    const user = await signInForPasswordRecovery('v1', '123456');
    expect(user.uid).toBe('email-user');
    expect(signInWithCredential).toHaveBeenCalledWith(auth, {
      verificationId: 'v1',
      code: '123456',
    });

    // 7. Successful password update, then signed out to log in again.
    await completePasswordRecovery('NewPass123');
    expect(updatePassword).toHaveBeenCalledWith(passwordAccount, 'NewPass123');
    expect(signOut).toHaveBeenCalled();
  });
});

describe('3. incorrect OTP', () => {
  test('shows the incorrect-code message and changes nothing', async () => {
    signInWithCredential.mockRejectedValue(
      Object.assign(new Error('bad code'), {code: 'auth/invalid-verification-code'}),
    );
    const error = await signInForPasswordRecovery('v1', '000000').catch(e => e);
    expect(getPhoneAuthErrorMessage(error, 'verify')).toMatch(/incorrect/i);
    expect(updatePassword).not.toHaveBeenCalled();
  });
});

describe('4. expired OTP', () => {
  test('asks for a new OTP', async () => {
    signInWithCredential.mockRejectedValue(
      Object.assign(new Error('expired'), {code: 'auth/session-expired'}),
    );
    const error = await signInForPasswordRecovery('v1', '123456').catch(e => e);
    expect(getPhoneAuthErrorMessage(error, 'verify')).toMatch(/expired.*new OTP/i);
    expect(updatePassword).not.toHaveBeenCalled();
  });
});

describe('5. unregistered mobile number', () => {
  test('the Firebase account created for it is deleted and nothing is reset', async () => {
    const newUser = {uid: 'new-user', providerData: [{providerId: 'phone'}]};
    signInWithCredential.mockResolvedValue({user: newUser});
    getAdditionalUserInfo.mockReturnValue({isNewUser: true});

    const error = await signInForPasswordRecovery('v1', '123456').catch(e => e);
    expect(error.code).toBe('auth/recovery-unavailable');
    expect(error.message).toBe(RECOVERY_UNAVAILABLE_MESSAGE);
    expect(deleteUser).toHaveBeenCalledWith(newUser);
    expect(signOut).toHaveBeenCalled();
    expect(updatePassword).not.toHaveBeenCalled();
  });

  test('a phone-only account (no password) is refused with the same message', async () => {
    signInWithCredential.mockResolvedValue({user: phoneOnlyAccount});

    const error = await signInForPasswordRecovery('v1', '123456').catch(e => e);
    expect(error.message).toBe(RECOVERY_UNAVAILABLE_MESSAGE);
    // An existing account is never deleted.
    expect(deleteUser).not.toHaveBeenCalled();
    expect(signOut).toHaveBeenCalled();
    expect(getAuthErrorMessage(error)).toBe(RECOVERY_UNAVAILABLE_MESSAGE);
  });

  test('the password step refuses to run without a verified recovery sign-in', async () => {
    auth.currentUser = phoneOnlyAccount;
    await expect(completePasswordRecovery('NewPass123')).rejects.toMatchObject({
      code: 'auth/recovery-expired',
    });
    expect(updatePassword).not.toHaveBeenCalled();
  });

  test('leaving the new password screen signs the recovery session out', async () => {
    auth.currentUser = passwordAccount;
    await cancelPasswordRecovery();
    expect(signOut).toHaveBeenCalled();
    expect(updatePassword).not.toHaveBeenCalled();
  });
});

describe('6. password mismatch and strength', () => {
  test('weak passwords are rejected before saving', () => {
    expect(validateNewPassword('short1')).toMatch(/at least 8/);
    expect(validateNewPassword('onlyletters')).toMatch(/letter and one number/);
    expect(validateNewPassword('GoodPass123')).toBe('');
  });

  test('the strength meter grows with the password', () => {
    expect(getPasswordStrength('').score).toBe(0);
    expect(getPasswordStrength('abc').label).toBe('Weak');
    expect(getPasswordStrength('goodpass1').score).toBeGreaterThanOrEqual(2);
    expect(getPasswordStrength('Good-Pass-1234').label).toBe('Strong');
  });
});

describe('Indian mobile numbers', () => {
  test('need exactly 10 digits for +91', () => {
    const india = {code: 'IN', dialCode: '+91'};
    expect(validatePhoneNumber('98765', india)).toMatch(/10-digit/);
    expect(validatePhoneNumber('9876543210', india)).toBe('');
  });
});

describe('linking a phone to the signed-in account', () => {
  test('links with the verified code so the phone can recover this account', async () => {
    auth.currentUser = {uid: 'email-user', providerData: [{providerId: 'password'}]};
    const {linkWithCredential} = require('@react-native-firebase/auth');
    await linkPhoneToCurrentUser('v9', '654321');
    expect(linkWithCredential).toHaveBeenCalledWith(auth.currentUser, {
      verificationId: 'v9',
      code: '654321',
    });
  });
});
