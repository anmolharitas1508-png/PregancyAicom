// Rules for email verification, kept free of Firebase calls so they can be
// tested and shared by AuthContext, the navigator and VerifyEmailScreen.

// Seconds before another verification email can be requested.
export const VERIFICATION_RESEND_COOLDOWN_SECONDS = 60;

// Backend error code for a token whose email is not verified yet.
export const EMAIL_NOT_VERIFIED_CODE = 'EMAIL_NOT_VERIFIED';

const hasPasswordSignIn = user =>
  Boolean(
    user?.providerData?.some(provider => provider?.providerId === 'password'),
  );

// True when the account signs in with email + password and Firebase has not
// confirmed the email yet. Google accounts arrive verified, and phone-only
// accounts have no password sign-in, so neither is ever blocked here.
export const requiresEmailVerification = user =>
  Boolean(user?.email) && user.emailVerified !== true && hasPasswordSignIn(user);

// Whole seconds left before a resend is allowed (0 = allowed now).
export const resendSecondsLeft = (sentAt, now = Date.now()) => {
  if (typeof sentAt !== 'number' || !Number.isFinite(sentAt)) {
    return 0;
  }
  const elapsed = Math.max(0, now - sentAt);
  const left = VERIFICATION_RESEND_COOLDOWN_SECONDS * 1000 - elapsed;
  return left > 0 ? Math.ceil(left / 1000) : 0;
};

export const isEmailNotVerifiedError = error =>
  error?.code === EMAIL_NOT_VERIFIED_CODE;
