import { apiRequest } from './apiClient';

export const getLegalDocument = docId =>
  apiRequest(`/legal/${encodeURIComponent(docId)}`, {
    authenticated: false,
    private: true,
  });

export const getLegalAcceptances = () =>
  apiRequest('/legal/acceptances', { private: true });

export const acceptLegalDocument = (docId, version) =>
  apiRequest(`/legal/${encodeURIComponent(docId)}/accept`, {
    method: 'POST',
    body: { version },
    private: true,
  });
