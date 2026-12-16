import { getToken, isTokenExpired, notifySessionExpired } from './auth';
import { buildAuthHeaders, parseApiError, safeFetch } from './client';

const API_BASE = '/api/matches';

function requireToken() {
  const token = getToken();
  if (!token) {
    const err = new Error('Please sign in to view your flatmate matches.');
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

/**
 * Fetch ranked flatmate matches for the logged-in seeker.
 * Preserves exact server ranking and scores without client-side sorting or recalculation.
 * Backend: GET /api/matches?page=0&size=20
 */
export async function getMatches(page = 0, size = 20) {
  requireToken();

  const safePage = Math.max(0, Number(page) || 0);
  const safeSize = Math.min(Math.max(1, Number(size) || 20), 50);

  const params = new URLSearchParams({
    page: String(safePage),
    size: String(safeSize),
  });

  const response = await safeFetch(`${API_BASE}?${params.toString()}`, {
    method: 'GET',
    headers: buildAuthHeaders({ json: true }),
  });

  if (!response.ok) {
    throw await parseApiError(
      response,
      response.status === 401
        ? 'Your session has expired. Please sign in again.'
        : `Failed to load matches (${response.status})`
    );
  }

  return response.json();
}

/**
 * Fetch a single ranked match by host userId.
 * Backend: GET /api/matches/{userId}
 */
export async function getMatchByUserId(userId) {
  if (!userId) {
    const err = new Error('Match user ID is required.');
    err.status = 400;
    throw err;
  }

  requireToken();

  const response = await safeFetch(`${API_BASE}/${encodeURIComponent(userId)}`, {
    method: 'GET',
    headers: buildAuthHeaders({ json: true }),
  });

  if (!response.ok) {
    throw await parseApiError(
      response,
      response.status === 404
        ? 'This match is no longer available.'
        : response.status === 401
          ? 'Your session has expired. Please sign in again.'
          : `Failed to load match (${response.status})`
    );
  }

  return response.json();
}
