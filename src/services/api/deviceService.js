import { apiRequest } from './apiClient';

export const registerDevice = ({ token, platform }) =>
  apiRequest('/devices', {
    method: 'POST',
    body: { token, kind: 'token', platform },
    private: true,
  });

export const unregisterDevice = deviceId =>
  apiRequest(`/devices/${encodeURIComponent(deviceId)}`, {
    method: 'DELETE',
    private: true,
  });

export const sendDeviceTestPush = () =>
  apiRequest('/devices/test-push', {
    method: 'POST',
    private: true,
  });
