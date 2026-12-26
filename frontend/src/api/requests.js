import { getToken, isTokenExpired, notifySessionExpired } from './auth';
import { buildAuthHeaders, safeFetch } from './client';

const API_BASE = '/api/requests';

const STATUS_FALLBACK_MESSAGES = {
  400: 'Please check the request details.',
  403: 'You do not have permission to do that.',
  404: 'The request was not found.',
  409: 'This request is no longer available or conflicts with the current state.',
};

function requireToken(message = 'Please sign in to manage room requests.') {
  const token = getToken();
  if (!token) {
    const err = new Error(message);
    err.status = 401;
    throw err;
  }
  if (isTokenExpired(token)) {
    notifySessionExpired();
    const err = new Error('Your session has expired. Please sign in again.');
    err.status = 401;
    throw err;
  }
  return token;
}

async function parseRequestError(response, fallbackMessage) {
  let message = fallbackMessage;
  let hasServerMessage = false;

  try {
    const errText = await response.text();
    if (errText) {
      try {
        const json = JSON.parse(errText);
        if (Array.isArray(json.errors) && json.errors.length > 0) {
          message = json.errors
            .map((error) => error.defaultMessage || error.message || String(error))
            .join(', ');
          hasServerMessage = true;
        } else if (
          typeof json.message === 'string' &&
          json.message.trim() &&
          !['Unauthorized', 'Bad Request', 'Forbidden', 'Not Found', 'Conflict'].includes(
            json.message.trim()
          )
        ) {
          message = json.message.trim();
          hasServerMessage = true;
        } else if (
          typeof json.detail === 'string' &&
          json.detail.trim() &&
          !['Unauthorized', 'Bad Request', 'Forbidden', 'Not Found', 'Conflict'].includes(
            json.detail.trim()
          )
        ) {
          message = json.detail.trim();
          hasServerMessage = true;
        }
      } catch {
        message = errText;
        hasServerMessage = true;
      }
    }
  } catch {
    // ignore body read failures
  }

  // An unauthenticated request to a protected endpoint gives a bare 403 with no
  // server explanation. Keep the user signed in for explained 403 business rules.
  const authFailure =
    response.status === 401 || (response.status === 403 && !hasServerMessage);
  if (authFailure && getToken()) {
    notifySessionExpired();
    message = 'Your session has expired. Please sign in again.';
  }

  const error = new Error(message);
  error.status = response.status;
  return error;
}

function fallbackFor(response, action) {
  return STATUS_FALLBACK_MESSAGES[response.status] || `Failed to ${action} (${response.status}).`;
}

function readPage(page, size) {
  return {
    safePage: Math.max(0, Number(page) || 0),
    safeSize: Math.min(Math.max(1, Number(size) || 20), 50),
  };
}

function requestPath(id, action) {
  if (!id) {
    const err = new Error('A request id is required.');
    err.status = 400;
    throw err;
  }
  return `${API_BASE}/${encodeURIComponent(id)}/${action}`;
}

/**
 * Send a room request to a listing host.
 * Backend: POST /api/requests
 */
export async function sendRequest(listingId, message = '') {
  requireToken('Please sign in to send a room request.');
  if (!listingId) {
    const err = new Error('Choose a room before sending a request.');
    err.status = 400;
    throw err;
  }

  const trimmedMessage = typeof message === 'string' ? message.trim() : '';
  const body = { listingId };
  if (trimmedMessage) body.message = trimmedMessage;

  const response = await safeFetch(API_BASE, {
    method: 'POST',
    headers: buildAuthHeaders({ json: true }),
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw await parseRequestError(response, fallbackFor(response, 'send this request'));
  }

  return response.json();
}

/**
 * Fetch requests received by the logged-in host.
 * Backend: GET /api/requests/incoming?page=0&size=20
 */
export async function getIncomingRequests(page = 0, size = 20) {
  requireToken('Please sign in to view room requests.');
  const { safePage, safeSize } = readPage(page, size);
  const params = new URLSearchParams({
    page: String(safePage),
    size: String(safeSize),
  });

  const response = await safeFetch(`${API_BASE}/incoming?${params.toString()}`, {
    method: 'GET',
    headers: buildAuthHeaders({ json: true }),
  });

  if (!response.ok) {
    throw await parseRequestError(response, fallbackFor(response, 'load room requests'));
  }

  return response.json();
}

/**
 * Fetch requests sent by the logged-in seeker.
 * Backend: GET /api/requests/outgoing?page=0&size=20
 */
export async function getOutgoingRequests(page = 0, size = 20) {
  requireToken('Please sign in to view your sent requests.');
  const { safePage, safeSize } = readPage(page, size);
  const params = new URLSearchParams({
    page: String(safePage),
    size: String(safeSize),
  });

  const response = await safeFetch(`${API_BASE}/outgoing?${params.toString()}`, {
    method: 'GET',
    headers: buildAuthHeaders({ json: true }),
  });

  if (!response.ok) {
    throw await parseRequestError(response, fallbackFor(response, 'load your sent requests'));
  }

  return response.json();
}

/**
 * Accept a pending request as its intended host recipient.
 * Backend: PUT /api/requests/{id}/accept
 */
export async function acceptRequest(requestId) {
  requireToken('Please sign in to respond to room requests.');
  const response = await safeFetch(requestPath(requestId, 'accept'), {
    method: 'PUT',
    headers: buildAuthHeaders({ json: true }),
  });

  if (!response.ok) {
    throw await parseRequestError(response, fallbackFor(response, 'accept this request'));
  }

  return response.json();
}

/**
 * Decline a pending request as its intended host recipient.
 * Backend: PUT /api/requests/{id}/decline
 */
export async function declineRequest(requestId) {
  requireToken('Please sign in to respond to room requests.');
  const response = await safeFetch(requestPath(requestId, 'decline'), {
    method: 'PUT',
    headers: buildAuthHeaders({ json: true }),
  });

  if (!response.ok) {
    throw await parseRequestError(response, fallbackFor(response, 'decline this request'));
  }

  return response.json();
}
