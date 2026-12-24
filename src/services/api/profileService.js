import { apiRequest } from './apiClient';
import { deviceLocaleHeaders } from './sessionService';

export const getProfile = () =>
  apiRequest('/profile', {
    headers: deviceLocaleHeaders(),
    private: true,
  });
