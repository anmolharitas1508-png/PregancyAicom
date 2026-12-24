import {
  isEmailNotVerifiedError,
  requiresEmailVerification,
  resendSecondsLeft,
} from './emailVerification';

const passwordUser = fields => ({
  uid: 'u1',
  email: 'asha@example.com',
  emailVerified: false,
  providerData: [{providerId: 'password'}],
  ...fields,
});

describe('requiresEmailVerification', () => {
  test('unverified email/password account must verify', () => {
    expect(requiresEmailVerification(passwordUser())).toBe(true);
  });

  test('verified email/password account is not blocked', () => {
    expect(requiresEmailVerification(passwordUser({emailVerified: true}))).toBe(
      false,
    );
  });

  test('Google account is never blocked', () => {
    expect(
      requiresEmailVerification({
        email: 'asha@gmail.com',
        emailVerified: false,
        providerData: [{providerId: 'google.com'}],
      }),
    ).toBe(false);
  });

  test('phone-only account is never blocked', () => {
    expect(
      requiresEmailVerification({
        email: null,
        emailVerified: false,
        phoneNumber: '+919876543210',
        providerData: [{providerId: 'phone'}],
      }),
    ).toBe(false);
  });

  test('no user', () => {
    expect(requiresEmailVerification(null)).toBe(false);
  });
});

describe('resendSecondsLeft', () => {
  test('60 second cooldown after a send', () => {
    expect(resendSecondsLeft(1000, 1000)).toBe(60);
    expect(resendSecondsLeft(1000, 1000 + 59001)).toBe(1);
    expect(resendSecondsLeft(1000, 1000 + 60000)).toBe(0);
  });

  test('no recorded send allows a resend', () => {
    expect(resendSecondsLeft(null)).toBe(0);
    expect(resendSecondsLeft(undefined)).toBe(0);
  });
});

test('isEmailNotVerifiedError matches the backend code', () => {
  expect(isEmailNotVerifiedError({status: 403, code: 'EMAIL_NOT_VERIFIED'})).toBe(
    true,
  );
  expect(isEmailNotVerifiedError({status: 403, code: 'FORBIDDEN'})).toBe(false);
});
