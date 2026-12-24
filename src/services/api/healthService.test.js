import {checkBackendHealth} from './healthService';
import {API_BASE_URL, apiRequest} from './apiClient';
import {getFirebaseToken} from '../firebaseToken';

jest.mock('../firebaseToken', () => ({
  getFirebaseToken: jest.fn(),
}));

describe('checkBackendHealth', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    getFirebaseToken.mockReset();
    global.fetch = jest.fn().mockResolvedValue({
      status: 200,
      ok: true,
      url: `${API_BASE_URL}/health`,
      headers: {get: jest.fn(() => null)},
      text: jest.fn().mockResolvedValue(JSON.stringify({status: 'ok'})),
    });
  });

  afterAll(() => {
    global.fetch = originalFetch;
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('requests the health route without requiring Firebase authentication', async () => {
    await expect(checkBackendHealth()).resolves.toEqual({status: 'ok'});

    expect(getFirebaseToken).not.toHaveBeenCalled();
    expect(global.fetch).toHaveBeenCalledWith(
      `${API_BASE_URL}/health`,
      expect.objectContaining({
        method: 'GET',
        headers: expect.not.objectContaining({
          Authorization: expect.anything(),
        }),
      }),
    );
  });

  test('keeps bearer authentication enabled for regular API requests', async () => {
    getFirebaseToken.mockResolvedValue('firebase-id-token');

    await apiRequest('/auth/me');

    expect(global.fetch).toHaveBeenCalledWith(
      `${API_BASE_URL}/auth/me`,
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer firebase-id-token',
        }),
      }),
    );
  });

  test('never logs the Firebase bearer token', async () => {
    const log = jest.spyOn(console, 'log').mockImplementation(() => {});
    getFirebaseToken.mockResolvedValue('firebase-id-token');

    await apiRequest('/auth/me');

    expect(log.mock.calls.flat().join(' ')).not.toContain('firebase-id-token');
  });
});
