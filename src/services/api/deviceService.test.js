import { apiRequest } from './apiClient';
import {
  registerDevice,
  sendDeviceTestPush,
  unregisterDevice,
} from './deviceService';

jest.mock('./apiClient', () => ({
  apiRequest: jest.fn(),
}));

describe('device API', () => {
  beforeEach(() => apiRequest.mockReset());

  test('registers the token privately and returns the server device ID', async () => {
    apiRequest.mockResolvedValue({ id: 'device-1' });

    await expect(
      registerDevice({ token: 'fcm-token', platform: 'android' }),
    ).resolves.toEqual({ id: 'device-1' });

    expect(apiRequest).toHaveBeenCalledWith('/devices', {
      method: 'POST',
      body: { token: 'fcm-token', kind: 'token', platform: 'android' },
      private: true,
    });
  });

  test('unregisters by the returned device ID', async () => {
    await unregisterDevice('device/id');

    expect(apiRequest).toHaveBeenCalledWith('/devices/device%2Fid', {
      method: 'DELETE',
      private: true,
    });
  });

  test('sends a setup test push without a body and returns counts only', async () => {
    const counts = { devices: 2, sent: 2, failed: 0, removed: 0 };
    apiRequest.mockResolvedValue(counts);

    await expect(sendDeviceTestPush()).resolves.toEqual(counts);

    expect(apiRequest).toHaveBeenCalledWith('/devices/test-push', {
      method: 'POST',
      private: true,
    });
  });
});
