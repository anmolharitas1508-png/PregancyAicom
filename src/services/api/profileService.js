import { apiRequest } from './apiClient';
import { deviceLocaleHeaders } from './sessionService';

export const getProfile = () =>
  apiRequest('/profile', {
    headers: deviceLocaleHeaders(),
    private: true,
  });

// PATCH /profile with only the changed fields; null clears an optional one.
// Nothing is saved if any field is wrong. Response: the whole profile.
export const updateProfile = fields =>
  apiRequest('/profile', {
    method: 'PATCH',
    headers: deviceLocaleHeaders(),
    body: fields,
    private: true,
  });
