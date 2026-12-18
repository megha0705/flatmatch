import { getToken } from './auth';
import { buildAuthHeaders, parseApiError, safeFetch } from './client';

const API_BASE = '/api/preferences';
const CACHED_PREFERENCES_KEY = 'roomie_user_preferences';

export function getCachedPreferences() {
  try {
    const raw = localStorage.getItem(CACHED_PREFERENCES_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setCachedPreferences(preferences) {
  if (!preferences) {
    localStorage.removeItem(CACHED_PREFERENCES_KEY);
    return;
  }
  try {
    localStorage.setItem(CACHED_PREFERENCES_KEY, JSON.stringify(preferences));
  } catch {
    // ignore storage quota failures
  }
}

export function clearCachedPreferences() {
  try {
    localStorage.removeItem(CACHED_PREFERENCES_KEY);
  } catch {
    // ignore
  }
}

/**
 * Fetch current user's preferences
 * Backend: GET /api/preferences/me
 */
export async function getPreferences() {
  const token = getToken();
  if (!token) {
    const err = new Error('Please sign in to view your lifestyle & budget preferences.');
    err.status = 401;
    throw err;
  }

  const response = await safeFetch(`${API_BASE}/me`, {
    method: 'GET',
    headers: buildAuthHeaders({ json: true }),
  });

  if (response.status === 404) {
    clearCachedPreferences();
    return { success: true, exists: false, preferences: null };
  }

  if (!response.ok) {
    throw await parseApiError(
      response,
      response.status === 401
        ? 'Your session has expired. Please sign in again.'
        : 'Failed to load preferences.'
    );
  }

  const data = await response.json();
  setCachedPreferences(data);
  return { success: true, exists: true, preferences: data };
}

/**
 * Save only the current user's mode.
 * Backend: PUT /api/preferences/me/looking-for (body: { lookingFor })
 */
export async function setLookingFor(lookingFor) {
  const token = getToken();
  if (!token) {
    const err = new Error('Please sign in to choose your mode.');
    err.status = 401;
    throw err;
  }

  const response = await safeFetch(`${API_BASE}/me/looking-for`, {
    method: 'PUT',
    headers: buildAuthHeaders({ json: true }),
    body: JSON.stringify({ lookingFor }),
  });

  if (!response.ok) {
    throw await parseApiError(response, 'Failed to save your mode.');
  }

  const data = await response.json();
  const cached = getCachedPreferences();
  if (cached && data?.lookingFor) {
    setCachedPreferences({ ...cached, lookingFor: data.lookingFor });
  }
  return data;
}

/**
 * Create or update current user's preferences
 * Backend: PUT /api/preferences/me
 */
export async function savePreferences(preferencesData) {
  const token = getToken();
  if (!token) {
    const err = new Error('Please sign in to save your preferences.');
    err.status = 401;
    throw err;
  }

  const response = await safeFetch(`${API_BASE}/me`, {
    method: 'PUT',
    headers: buildAuthHeaders({ json: true }),
    body: JSON.stringify(preferencesData),
  });

  if (!response.ok) {
    throw await parseApiError(
      response,
      response.status === 401
        ? 'Your session has expired. Please sign in again.'
        : 'Failed to save preferences.'
    );
  }

  const data = await response.json();
  setCachedPreferences(data);
  return { success: true, preferences: data };
}
