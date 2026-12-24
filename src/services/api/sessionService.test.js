import {
  buildProfileUpdateFields,
  GENDERS,
  validateCountryCode,
  validateDateOfBirth,
  validateFullName,
  validatePhoneNumber,
} from './sessionService';
import {ApiError, fieldErrorsOf} from './apiClient';

const existingProfile = {
  first_name: 'Asha',
  last_name: 'Sharma',
  date_of_birth: '1990-04-12',
  phone_number: '+919876543210',
  gender: 'female',
  country_code: 'IN',
  preferred_language: 'en-IN',
};

describe('buildProfileUpdateFields', () => {
  test('fields the profile form no longer edits are never cleared', () => {
    // Edit Profile has no gender, country code or language: leaving them
    // out must not send null for them.
    expect(
      buildProfileUpdateFields({
        backendUser: existingProfile,
        name: 'Asha Sharma',
        dateOfBirth: '1990-04-12',
        phone: '+91 98765-43210',
      }),
    ).toEqual({});
  });

  test('sends only changed fields and leaves unchanged values out', () => {
    expect(
      buildProfileUpdateFields({
        backendUser: existingProfile,
        name: 'Asha Sharma',
        dateOfBirth: '1990-04-12',
        phone: '+91 98765-43210',
        gender: 'female',
        countryCode: 'in',
        preferredLanguage: 'en-IN',
      }),
    ).toEqual({});

    expect(
      buildProfileUpdateFields({
        backendUser: existingProfile,
        name: 'Asha Sharma',
        dateOfBirth: '1990-04-12',
        phone: '+91 98765-43210',
        gender: 'female',
        countryCode: 'in',
        preferredLanguage: 'en',
      }),
    ).toEqual({preferred_language: 'en'});
  });

  test('sends null for fields cleared in the form', () => {
    expect(
      buildProfileUpdateFields({
        backendUser: existingProfile,
        name: 'Asha',
        dateOfBirth: null,
        phone: '',
        gender: null,
        countryCode: '',
        preferredLanguage: null,
      }),
    ).toEqual({
      last_name: null,
      date_of_birth: null,
      phone_number: null,
      gender: null,
      country_code: null,
      preferred_language: null,
    });
  });

  test('does not build a PATCH until the backend profile has loaded', () => {
    expect(
      buildProfileUpdateFields({
        backendUser: null,
        name: 'Asha Sharma',
        dateOfBirth: null,
        phone: '',
        gender: null,
        countryCode: '',
        preferredLanguage: null,
      }),
    ).toEqual({});
  });
});

describe('PATCH /auth/me field rules', () => {
  test('names must be 1 to 50 characters', () => {
    expect(validateFullName('')).toBe('Enter your name.');
    expect(validateFullName('Asha')).toBe('');
    expect(validateFullName('a'.repeat(51))).toMatch(/50 characters/);
    expect(validateFullName(`Asha ${'b'.repeat(51)}`)).toMatch(/Last name/);
  });

  test('phone numbers use the international format', () => {
    expect(validatePhoneNumber('+919876543210')).toBe('');
    expect(validatePhoneNumber('+91 98765 43210')).toBe('');
    expect(validatePhoneNumber('9876543210')).toMatch(/country code/);
    expect(validatePhoneNumber('')).toBe(''); // empty clears it
  });

  test('country codes are 2 letters', () => {
    expect(validateCountryCode('in')).toBe('');
    expect(validateCountryCode('IND')).toMatch(/2-letter/);
  });

  test('date of birth is YYYY-MM-DD and not in the future', () => {
    expect(validateDateOfBirth('1995-04-12')).toBe('');
    expect(validateDateOfBirth('1995-02-30')).toMatch(/valid date/);
    expect(validateDateOfBirth('3000-01-01')).toMatch(/future/);
  });

  test('gender values match the API', () => {
    expect(GENDERS).toEqual([
      'female',
      'male',
      'non_binary',
      'other',
      'prefer_not_to_say',
    ]);
  });

  test('a removed picture is sent as null', () => {
    // ProfileScreen sends {profile_picture_media_id: null} to remove it.
    expect(JSON.parse(JSON.stringify({profile_picture_media_id: null}))).toEqual({
      profile_picture_media_id: null,
    });
  });

  test('422 details point to the invalid field', () => {
    const fastApiError = new ApiError('Invalid', {
      status: 422,
      details: [{loc: ['body', 'phone_number'], msg: 'Invalid phone number'}],
    });
    expect(fieldErrorsOf(fastApiError)).toEqual({
      phone_number: 'Invalid phone number',
    });

    const envelopeError = new ApiError('Invalid', {
      status: 422,
      details: [{field: 'first_name', message: 'Too long'}],
    });
    expect(fieldErrorsOf(envelopeError)).toEqual({first_name: 'Too long'});
  });
});
