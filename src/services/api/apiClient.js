import {getFirebaseToken} from '../firebaseToken'; 

export const API_BASE_URL = 'https://pregnancy-ai-backend-dev.vercel.app';

const REQUEST_TIMEOUT_MS = 15000;

const VERCEL_PROTECTION_BYPASS = '';

export const devBypassHeaders = () =>
  __DEV__ && VERCEL_PROTECTION_BYPASS
    ? {'x-vercel-protection-bypass': VERCEL_PROTECTION_BYPASS}
    : {};

const isVercelProtectionResponse = (response, data) =>
  (typeof response.url === 'string' &&
    response.url.includes('vercel.com/sso')) ||
  (typeof data === 'string' &&
    /Vercel Authentication|Protected deployment/i.test(data)) ||
  /Protected deployment/i.test(data?.error?.message || data?.message || '');

export class ApiError extends Error { 
  constructor(message, {status, code, details, requestId} = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.requestId = requestId;
  }
}

const fieldOf = item => {
  if (typeof item?.field === 'string') {
    return item.field;
  }
  if (Array.isArray(item?.loc)) {
    const parts = item.loc.filter(part => part !== 'body');
    return parts.length ? String(parts[parts.length - 1]) : '';
  }
  return '';
};

const messageOf = item =>
  typeof item === 'string'
    ? item
    : item?.message || item?.reason || item?.msg || '';

const parseError = (body, status) => {
  const envelope = body?.error;
  const details = Array.isArray(envelope?.details)
    ? envelope.details
    : Array.isArray(body?.detail)
    ? body.detail
    : [];
  const detailText = details
    .map(item => {
      const field = fieldOf(item);
      const text = messageOf(item);
      return field && text ? `${field}: ${text}` : text;
    })
    .filter(Boolean)
    .join('\n');
  const message =
    (typeof envelope?.message === 'string' && envelope.message) ||
    (typeof body?.detail === 'string' && body.detail) ||
    detailText ||
    `Request failed (${status}).`;
  return {
    message,
    code: envelope?.code,
    details,
    requestId: envelope?.request_id,
  };
};
export const fieldErrorsOf = error => {
  const result = {};
  (Array.isArray(error?.details) ? error.details : []).forEach(item => {
    const field = fieldOf(item);
    if (field && !result[field]) {
      result[field] = messageOf(item) || 'Invalid value.';
    }
  });
  return result;
};

const parseBody = async response => {
  const text = await response.text();
  if (!text) {
    return null;
  }
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
};

const isFormData = body =>
  typeof FormData !== 'undefined' && body instanceof FormData;
     
const send = async (path, {method, body, token, headers, timeoutMs}) => {
  console.log('----------token', token);
  const controller = new AbortController();
  const timer = setTimeout( 
    () => controller.abort(),
    timeoutMs || REQUEST_TIMEOUT_MS,
  );
  const multipart = isFormData(body);
  try { 
    return await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...devBypassHeaders(),
        ...headers,
        ...(token ? {Authorization: `Bearer ${token}`} : {}),w
        ...(body !== undefined && !multipart
          ? {'Content-Type': 'application/json'}
          : {}),
      },
      body: body === undefined || multipart ? body : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (error) {
    if (__DEV__) {
      console.warn(
        `[API] ${method} ${path} → no response (${
          error?.name === 'AbortError' ? 'timed out' : error?.message
        })`,
      );
    }
    throw new ApiError(
      error?.name === 'AbortError'
        ? 'The server took too long to respond. Please try again.'
        : 'Network error. Check your internet connection and try again.',
      {status: 0},
    );
  } finally { 
    clearTimeout(timer);
  }
};


const logResponse = (method, path, response, data, startedAt, isPrivate) => {
  if (!__DEV__) {
    return;
  }
  const ms = Date.now() - startedAt;
  const requestId =
    response.headers?.get?.('x-request-id') || data?.error?.request_id || '';
  const label = `[API] ${method} ${path} → ${response.status} (${ms} ms)${
    requestId ? ` ${requestId}` : ''
  }`;
  const log = response.ok ? console.log : console.warn;
  if (isPrivate) {
    log(label);
  } else {
    log(label, data);
  }
};

export const apiRequest = async (
  path,
  {
    method = 'GET',
    body,
    headers,
    timeoutMs,
    authenticated = true,
    private: isPrivate = false,
  } = {},
) => {
  const startedAt = Date.now();
  let response = await send(path, { 
    method,
    body,
    headers,
    timeoutMs,
    token: authenticated ? await getFirebaseToken() : null,
  });
  let data = await parseBody(response);
  if (
    authenticated &&
    response.status === 401 &&
    !isVercelProtectionResponse(response, data)
  ) {
    logResponse(method, path, response, data, startedAt, isPrivate);
    if (__DEV__) {
      console.log(`[API] ${method} ${path} retrying with a new token`);
    }
    response = await send(path, {
      method,
      body,
      headers,
      timeoutMs,
      token: await getFirebaseToken(true),
    });
    data = await parseBody(response);
  }
  logResponse(method, path, response, data, startedAt, isPrivate);

  if (isVercelProtectionResponse(response, data)) {
    if (__DEV__) {
      console.log(
        `${method} ${path} blocked by Vercel Deployment Protection. Turn off ` +
          'Vercel Authentication for the backend project, or set ' +
          'VERCEL_PROTECTION_BYPASS in src/services/api/apiClient.js.',
      );
    }
    throw new ApiError(
      'The server is not reachable right now. Please try again later.',
      {status: response.status, code: 'DEPLOYMENT_PROTECTED'},
    );
  }

  if (!response.ok) {
    const {message, ...rest} = parseError(data, response.status);
    throw new ApiError(message, {status: response.status, ...rest});
  }
  return data;
};



