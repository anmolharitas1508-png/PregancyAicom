import { apiRequest } from './apiClient';
import { deviceLocaleHeaders } from './sessionService';
import { getProfile } from './profileService';

jest.mock('./apiClient', () => ({ apiRequest: jest.fn() }));
jest.mock('./sessionService', () => ({
  deviceLocaleHeaders: jest.fn(),
}));

describe('GET /profile', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    deviceLocaleHeaders.mockReturnValue({
      'Accept-Timezone': 'Asia/Kolkata',
      'Accept-Language': 'en-IN',
    });
  });

  test('sends the device timezone and keeps the response private', () => {
    getProfile();

    expect(apiRequest).toHaveBeenCalledWith('/profile', {
      headers: {
        'Accept-Timezone': 'Asia/Kolkata',
        'Accept-Language': 'en-IN',
      },
      private: true,
    });
  });
});
