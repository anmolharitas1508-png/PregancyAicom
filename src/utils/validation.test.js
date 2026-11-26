import {isValidEmail} from './validation';

describe('isValidEmail', () => {
  it('accepts a valid email address', () => {
    expect(isValidEmail('parent@example.com')).toBe(true);
  });

  it('rejects missing or malformed email addresses', () => {
    expect(isValidEmail('')).toBe(false);
    expect(isValidEmail('parent@example')).toBe(false);
    expect(isValidEmail('parent @example.com')).toBe(false);
  });
});
