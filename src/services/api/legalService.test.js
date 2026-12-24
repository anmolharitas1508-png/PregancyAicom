import { apiRequest } from './apiClient';
import {
  acceptLegalDocument,
  getLegalAcceptances,
  getLegalDocument,
} from './legalService';

jest.mock('./apiClient', () => ({ apiRequest: jest.fn() }));

test('GET /legal/acceptances keeps acceptance records private', () => {
  getLegalAcceptances();

  expect(apiRequest).toHaveBeenCalledWith('/legal/acceptances', {
    private: true,
  });
});

test('GET /legal/{doc_id} is public and does not log document contents', () => {
  getLegalDocument('privacy');

  expect(apiRequest).toHaveBeenCalledWith('/legal/privacy', {
    authenticated: false,
    private: true,
  });
});

test('POST /legal/{doc_id}/accept sends the current version privately', () => {
  acceptLegalDocument('terms', 'draft-2026-12-18');

  expect(apiRequest).toHaveBeenCalledWith('/legal/terms/accept', {
    method: 'POST',
    body: { version: 'draft-2026-12-18' },
    private: true,
  });
});
