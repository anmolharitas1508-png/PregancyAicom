import {apiRequest} from './apiClient';
import {newIdempotencyKey} from './idempotency';

// Partner access. Invite codes let another account see pregnancy data, so
// every call is `private`: only the status is logged, never codes or names.

export const PARTNER_POLL_INTERVAL_MS = 5000;
export const PARTNER_CODE_MAX_LENGTH = 20;

const call = (path, options) =>
  apiRequest(path, {private: true, ...options});

// GET /partner → {state: none | invited | connected | joined, ...}. Not
// counted toward rate limits: poll it while a code is on screen.
export const getPartner = () => call('/partner');

// DELETE /partner: removes the connected partner.
export const removePartner = () => call('/partner', {method: 'DELETE'});

// POST /partner/invite. `sharing` is {type_id: boolean}.
export const createPartnerInvite = (sharing, idempotencyKey) =>
  call('/partner/invite', {
    method: 'POST',
    body: sharing && Object.keys(sharing).length ? {sharing} : {},
    headers: {'Idempotency-Key': idempotencyKey || newIdempotencyKey()},
  });

export const cancelPartnerInvite = () =>
  call('/partner/invite', {method: 'DELETE'});

// POST /partner/invite/new-code: the old code stops working at once.
export const refreshPartnerInviteCode = () =>
  call('/partner/invite/new-code', {method: 'POST'});

export const setPartnerSharing = (typeId, shared) =>
  call(`/partner/sharing/${encodeURIComponent(typeId)}`, {
    method: 'PATCH',
    body: {shared},
  });

// POST /partner/preview: whose pregnancy it is and what will be shared.
// Does not use the code up.
export const previewPartnerCode = code =>
  call('/partner/preview', {method: 'POST', body: {code}});

export const joinPartner = (code, idempotencyKey) =>
  call('/partner/join', {
    method: 'POST',
    body: {code},
    headers: {'Idempotency-Key': idempotencyKey || newIdempotencyKey()},
  });

// DELETE /partner/linked: the partner ends the link from their side.
export const leavePartner = () => call('/partner/linked', {method: 'DELETE'});
