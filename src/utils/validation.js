export const isValidEmail = email =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

export const MIN_PASSWORD_LENGTH = 8;

// Rules for new passwords (signup). Returns an error message or ''.
export const validateNewPassword = password => {
  if (!password) {
    return 'Enter a password.';
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return 'Password must include at least one letter and one number.';
  }
  if (/\s/.test(password)) {
    return 'Password cannot contain spaces.';
  }
  return '';
};

// Strength meter for the new-password screen: 0 (empty) to 4 (strong).
// Saving still uses validateNewPassword; this only guides the user.
export const getPasswordStrength = password => {
  if (!password) {
    return {score: 0, label: ''};
  }
  let score = 0;
  if (password.length >= MIN_PASSWORD_LENGTH) {
    score += 1;
  }
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) {
    score += 1;
  }
  if (/\d/.test(password)) {
    score += 1;
  }
  if (/[^A-Za-z0-9\s]/.test(password) || password.length >= 12) {
    score += 1;
  }
  // Anything that fails the rules is "Weak"; a valid password is at least "Fair".
  const finalScore = validateNewPassword(password) ? 1 : Math.max(score, 2);
  return {
    score: finalScore,
    label: ['', 'Weak', 'Fair', 'Good', 'Strong'][finalScore],
  };
};
