import {
  registerFcmDeviceToken,
  unregisterFcmDevice,
} from './deviceTokenService';

const mockGetItem = jest.fn();
const mockSetItem = jest.fn();
const mockRemoveItem = jest.fn();
const mockRegisterDevice = jest.fn();
const mockUnregisterDevice = jest.fn();

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: (...args) => mockGetItem(...args),
    setItem: (...args) => mockSetItem(...args),
    removeItem: (...args) => mockRemoveItem(...args),
  },
}));
jest.mock('react-native', () => ({
  Platform: { OS: 'android' },
}));
jest.mock('./api/deviceService', () => ({
  registerDevice: (...args) => mockRegisterDevice(...args),
  unregisterDevice: (...args) => mockUnregisterDevice(...args),
}));

describe('FCM device registration', () => {
  beforeEach(() => {
    mockGetItem.mockReset().mockResolvedValue(null);
    mockSetItem.mockReset().mockResolvedValue();
    mockRemoveItem.mockReset().mockResolvedValue();
    mockRegisterDevice.mockReset().mockResolvedValue({ id: 'device-1' });
    mockUnregisterDevice.mockReset().mockResolvedValue();
  });

  test('registers the current token and persists only the returned device ID', async () => {
    await expect(registerFcmDeviceToken('fcm-token')).resolves.toBe('device-1');

    expect(mockRegisterDevice).toHaveBeenCalledWith({
      token: 'fcm-token',
      platform: 'android',
    });
    expect(mockSetItem).toHaveBeenLastCalledWith(
      '@PregancyAico/fcm-device-ids',
      JSON.stringify(['device-1']),
    );
  });

  test('removes the previous registration when FCM provides a replacement token', async () => {
    mockGetItem.mockResolvedValue(JSON.stringify(['old-device']));
    mockRegisterDevice.mockResolvedValue({ id: 'new-device' });

    await expect(registerFcmDeviceToken('new-fcm-token')).resolves.toBe(
      'new-device',
    );

    expect(mockUnregisterDevice).toHaveBeenCalledWith('old-device');
    expect(mockSetItem).toHaveBeenLastCalledWith(
      '@PregancyAico/fcm-device-ids',
      JSON.stringify(['new-device']),
    );
  });

  test('unregisters and clears all stored device IDs', async () => {
    mockGetItem.mockResolvedValue(JSON.stringify(['device-1', 'device-2']));

    await unregisterFcmDevice();

    expect(mockUnregisterDevice).toHaveBeenCalledTimes(2);
    expect(mockUnregisterDevice).toHaveBeenNthCalledWith(1, 'device-1');
    expect(mockUnregisterDevice).toHaveBeenNthCalledWith(2, 'device-2');
    expect(mockRemoveItem).toHaveBeenCalledWith('@PregancyAico/fcm-device-ids');
  });
});
