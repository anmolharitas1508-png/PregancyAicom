import {
  getCountryFlag,
  getInternationalPhoneNumber,
  phoneCountries,
  validatePhoneNumber,
} from './phoneNumbers';

describe('getCountryFlag', () => {
  it('converts an ISO country code to its flag emoji', () => {
    expect(getCountryFlag('IN')).toBe('🇮🇳');
    expect(getCountryFlag('us')).toBe('🇺🇸');
  });

  it('returns an empty string for invalid country codes', () => {
    expect(getCountryFlag('')).toBe('');
    expect(getCountryFlag('USA')).toBe('');
  });
});

describe('phoneCountries', () => {
  it('includes international calling codes with unique country identifiers', () => {
    const countryCodes = phoneCountries.map(country => country.code);

    expect(phoneCountries[0].code).toBe('IN');
    expect(phoneCountries.length).toBeGreaterThanOrEqual(220);
    expect(phoneCountries).toEqual(
      expect.arrayContaining([
        expect.objectContaining({code: 'US', dialCode: '+1'}),
        expect.objectContaining({code: 'GB', dialCode: '+44'}),
        expect.objectContaining({code: 'JP', dialCode: '+81'}),
        expect.objectContaining({code: 'ZA', dialCode: '+27'}),
      ]),
    );
    expect(new Set(countryCodes).size).toBe(countryCodes.length);
    expect(phoneCountries.every(country => /^\+\d+$/.test(country.dialCode))).toBe(
      true,
    );
  });
});

describe('validatePhoneNumber', () => {
  it('requires exactly ten digits for an Indian mobile number', () => {
    const india = {code: 'IN', dialCode: '+91'};

    expect(validatePhoneNumber('9876543210', india)).toBe('');
    expect(validatePhoneNumber('987654321', india)).toMatch(/10-digit/);
    expect(validatePhoneNumber('98765432101', india)).toMatch(/10-digit/);
    expect(validatePhoneNumber('98765 43210', india)).toMatch(/10-digit/);
  });

  it('validates a reasonable international number length', () => {
    expect(validatePhoneNumber('6505553434', {code: 'US'})).toBe('');
    expect(validatePhoneNumber('123', {code: 'US'})).toMatch(/valid mobile/);
  });
});

it('formats a number in Firebase E.164 form', () => {
  expect(
    getInternationalPhoneNumber('9876543210', {
      code: 'IN',
      dialCode: '+91',
    }),
  ).toBe('+919876543210');
});
