import {apiRequest} from './apiClient';

export const checkBackendHealth = () =>
  apiRequest('/health', {method: 'GET', authenticated: false});
