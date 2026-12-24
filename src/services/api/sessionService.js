import {apiRequest} from './apiClient';

export const NAME_MAX_LENGTH = 50;
export const GENDERS = [
  'female',
  'male',
  'non_binary',
  'other',
  'prefer_not_to_say',
];

export const GENDER_OPTIONS = [
  {value: 'female', label: 'Female'},
  {value: 'male', label: 'Male'},
  {value: 'non_binary', label: 'Non-binary'},
  {value: 'other', label: 'Other'},
  {value: 'prefer_not_to_say', label: 'Prefer not to say'},
];

export const LANGUAGE_OPTIONS = [
  {value: 'en-IN', label: 'English (India)'},
  {value: 'hi-IN', label: 'Hindi'},
  {value: 'en', label: 'English'},
];


export const PHONE_PATTERN = /^\+[1-9]\d{6,14}$/;
export const COUNTRY_CODE_PATTERN = /^[A-Z]{2}$/;


export const normalizePhoneNumber = value =>
  (value || '').replace(/[\s()-]/g, '');

export const validatePhoneNumber = value => {
  const phone = normalizePhoneNumber(value);
  if (!phone) {
    return '';
  }
  return PHONE_PATTERN.test(phone)
    ? ''
    : 'Enter the number with country code, for example +919876543210.';
};

export const validateCountryCode = value => {
  const code = (value || '').trim().toUpperCase();
  if (!code) {
    return '';
  }
  return COUNTRY_CODE_PATTERN.test(code)
    ? ''
    : 'Enter a 2-letter country code, for example IN.';
};


export const validateDateOfBirth = value => {
  if (!value) {
    return '';
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const date = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : null;
  if (
    !date ||
    date.getFullYear() !== Number(match[1]) ||
    date.getMonth() !== Number(match[2]) - 1 ||
    date.getDate() !== Number(match[3])
  ) {
    return 'Choose a valid date of birth.';
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return date > today ? 'Date of birth cannot be in the future.' : '';
};

export const deviceLocaleHeaders = () => {
  const headers = {};
  try {
    const {locale, timeZone} = Intl.DateTimeFormat().resolvedOptions();
    if (locale) {
      headers['Accept-Language'] = locale;
    }
    if (timeZone) {
      headers['Accept-Timezone'] = timeZone;
    }
  } catch {
 
  }
  return headers;
};


export const createBackendSession = () =>
  apiRequest('/auth/session', {
    method: 'POST',
    headers: deviceLocaleHeaders(),
    private: true,
  });


export const getMe = () => apiRequest('/auth/me', {private: true});


export const updateMe = fields =>
  apiRequest('/auth/me', {method: 'PATCH', body: fields, private: true});

export const deleteMe = () => apiRequest('/auth/me', {method: 'DELETE'});


export const fullNameOf = backendUser =>
  [backendUser?.first_name, backendUser?.last_name]
    .filter(part => typeof part === 'string' && part.trim())
    .join(' ');

export const splitFullName = fullName => {
  const [first = '', ...rest] = fullName.trim().split(/\s+/);
  return {first_name: first, last_name: rest.join(' ') || null};
};

export const buildProfileUpdateFields = ({
  backendUser,
  name,
  dateOfBirth,
  phone,
  gender,
  countryCode,
  preferredLanguage,
}) => {
  if (!backendUser) {
    return {};
  }

  const fields = {};
  const cleanName = (name || '').trim().replace(/\s+/g, ' ');
  if (cleanName && cleanName !== fullNameOf(backendUser)) {
    const {first_name, last_name} = splitFullName(cleanName);
    if (first_name !== backendUser.first_name) {
      fields.first_name = first_name;
    }
    if (last_name !== (backendUser.last_name || null)) {
      fields.last_name = last_name;
    }
  }

  const normalizedDateOfBirth = dateOfBirth || null;
  if (normalizedDateOfBirth !== (backendUser.date_of_birth ?? null)) {
    fields.date_of_birth = normalizedDateOfBirth;
  }

  const optional = {
    phone_number: normalizePhoneNumber(phone) || null,
    gender: gender || null,
    country_code: (countryCode || '').trim().toUpperCase() || null,
    preferred_language: preferredLanguage || null,
  };
  // A field the screen does not edit (passed as undefined) is never sent,
  // so it is not cleared on the backend.
  const given = {
    phone_number: phone,
    gender,
    country_code: countryCode,
    preferred_language: preferredLanguage,
  };
  Object.entries(optional).forEach(([key, value]) => {
    if (given[key] === undefined) {
      return;
    }
    if (value !== (backendUser[key] ?? null)) {
      fields[key] = value;
    }
  });

  return fields;
};


export const validateFullName = fullName => {
  const {first_name, last_name} = splitFullName(fullName);
  if (!first_name) {
    return 'Enter your name.';
  }
  if (first_name.length > NAME_MAX_LENGTH) {
    return `First name must be ${NAME_MAX_LENGTH} characters or fewer.`;
  }
  if (last_name && last_name.length > NAME_MAX_LENGTH) {
    return `Last name must be ${NAME_MAX_LENGTH} characters or fewer.`;
  }
  return '';
};
