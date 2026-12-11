import { getToken } from './auth';

const API_BASE = '/api/matches';

/**
 * @typedef {'GREAT' | 'GOOD' | 'POSSIBLE'} MatchBand
 * @typedef {'GOOD' | 'NEUTRAL' | 'WARNING'} FactorTone
 *
 * @typedef {Object} MatchFactorResponse
 * @property {string} label
 * @property {number} percent - 0 to 100
 * @property {FactorTone} tone
 * @property {string} reason
 *
 * @typedef {Object} MatchListingSummary
 * @property {string} id
 * @property {string} title
 * @property {string} locality
 * @property {number} rentPerPerson
 * @property {string} roomType
 * @property {string} [availableFrom]
 * @property {number} [spotsAvailable]
 * @property {string | null} [photoUrl]
 *
 * @typedef {Object} MatchResponse
 * @property {string} userId
 * @property {string} name
 * @property {number | null} [age]
 * @property {string} occupation
 * @property {string | null} [organization]
 * @property {string | null} [photoUrl]
 * @property {boolean} emailVerified
 * @property {number} score - 0 to 100
 * @property {MatchBand} band
 * @property {string[]} highlights
 * @property {string[]} warnings
 * @property {MatchFactorResponse[]} factors
 * @property {MatchListingSummary[]} listings
 *
 * @typedef {Object} MatchesPageResponse
 * @property {MatchResponse[]} content
 * @property {number} page
 * @property {number} size
 * @property {number} totalElements
 * @property {number} totalPages
 */

function getAuthHeaders() {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

async function parseErrorResponse(response, fallbackMessage) {
  let message = fallbackMessage;
  try {
    const errText = await response.text();
    if (errText) {
      try {
        const json = JSON.parse(errText);
        message = json.message || json.error || errText;
      } catch {
        message = errText;
      }
    }
  } catch {
    // ignore body read failures
  }
  const error = new Error(message);
  error.status = response.status;
  return error;
}

/**
 * Fetch ranked flatmate matches for the logged-in seeker.
 * Preserves exact server ranking and scores without client-side sorting or recalculation.
 * Backend: GET /api/matches?page=0&size=20
 *
 * @param {number} [page=0]
 * @param {number} [size=20]
 * @returns {Promise<MatchesPageResponse>}
 */
export async function getMatches(page = 0, size = 20) {
  const safePage = Math.max(0, Number(page) || 0);
  const safeSize = Math.min(Math.max(1, Number(size) || 20), 50);

  const token = getToken();
  if (!token) {
    const err = new Error('Please log in to view your flatmate matches.');
    err.status = 401;
    throw err;
  }

  const params = new URLSearchParams({
    page: String(safePage),
    size: String(safeSize),
  });

  const response = await fetch(`${API_BASE}?${params.toString()}`, {
    method: 'GET',
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw await parseErrorResponse(
      response,
      response.status === 401
        ? 'Your session has expired. Please log in again.'
        : `Failed to load matches (${response.status})`
    );
  }

  return response.json();
}

/**
 * Fetch a single ranked match by host userId.
 * Backend: GET /api/matches/{userId}
 *
 * @param {string} userId
 * @returns {Promise<MatchResponse>}
 */
export async function getMatchByUserId(userId) {
  if (!userId) {
    const err = new Error('Match user ID is required.');
    err.status = 400;
    throw err;
  }

  const token = getToken();
  if (!token) {
    const err = new Error('Please log in to view this match.');
    err.status = 401;
    throw err;
  }

  const response = await fetch(`${API_BASE}/${encodeURIComponent(userId)}`, {
    method: 'GET',
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw await parseErrorResponse(
      response,
      response.status === 404
        ? 'This match is no longer available.'
        : response.status === 401
          ? 'Your session has expired. Please log in again.'
          : `Failed to load match (${response.status})`
    );
  }

  return response.json();
}
