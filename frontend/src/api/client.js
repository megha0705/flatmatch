import { getToken, isTokenExpired, notifySessionExpired } from './auth';

export function buildAuthHeaders({ json = false } = {}) {
  const token = getToken();
  const headers = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (json) {
    headers['Content-Type'] = 'application/json';
  }
  return headers;
}

export async function parseApiError(response, fallbackMessage) {
  let message = fallbackMessage;
  try {
    const errText = await response.text();
    if (!errText && [502, 503, 504].includes(response.status)) {
      message = 'Cannot reach the backend server. Make sure the Spring Boot server is running.';
    } else if (errText) {
      try {
        const json = JSON.parse(errText);
        if (Array.isArray(json.errors) && json.errors.length > 0) {
          message = json.errors.map((e) => e.defaultMessage || e.message || String(e)).join(', ');
        } else {
          const genericHttpError = ['Unauthorized', 'Bad Request', 'Forbidden', 'Not Found'].includes(json.error);
          message = json.message || json.detail || (json.error && !genericHttpError ? json.error : fallbackMessage) || errText;
        }
      } catch {
        message = errText;
      }
    }
  } catch {
    // ignore body read failures
  }

  // Spring's JwtAuthenticationFilter leaves expired/invalid JWTs unauthenticated,
  // which results in 401 or 403 on protected endpoints. Sign out immediately.
  if ((response.status === 401 || response.status === 403) && getToken()) {
    notifySessionExpired();
    message = 'Your session has expired. Please sign in again.';
  }

  const error = new Error(message);
  error.status = response.status;
  return error;
}

export async function safeFetch(url, options = {}) {
  const token = getToken();
  const hasAuthHeader = Boolean(options?.headers?.Authorization);
  if (hasAuthHeader && token && isTokenExpired(token)) {
    notifySessionExpired();
    const err = new Error('Your session has expired. Please sign in again.');
    err.status = 401;
    throw err;
  }

  try {
    return await fetch(url, options);
  } catch {
    const err = new Error('Cannot reach the server. Please check your connection and make sure the backend is running.');
    err.status = 0;
    throw err;
  }
}
