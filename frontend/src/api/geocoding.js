import { getToken } from './auth';
import { buildAuthHeaders, parseApiError, safeFetch } from './client';

const API_BASE = '/api/geocoding';

/**
 * Search places through the authenticated backend geocoding proxy.
 * Backend: GET /api/geocoding/search?q=...
 */
export async function searchGeocoding(query) {
  const token = getToken();
  if (!token) {
    const err = new Error('Please sign in to search locations.');
    err.status = 401;
    throw err;
  }

  const q = String(query ?? '').trim();
  if (q.length < 2) {
    return [];
  }

  const response = await safeFetch(`${API_BASE}/search?q=${encodeURIComponent(q)}`, {
    method: 'GET',
    headers: buildAuthHeaders({ json: true }),
  });

  if (!response.ok) {
    throw await parseApiError(response, 'Failed to search places. Please try again.');
  }

  const data = await response.json();
  return Array.isArray(data) ? data : [];
}

/**
 * Look up a readable address for coordinates through the authenticated proxy.
 * Backend: GET /api/geocoding/reverse?lat=...&lng=...
 */
export async function reverseGeocode(latitude, longitude) {
  const token = getToken();
  if (!token) {
    const err = new Error('Please sign in to look up addresses.');
    err.status = 401;
    throw err;
  }

  const params = new URLSearchParams({
    lat: String(latitude),
    lng: String(longitude),
  });
  const response = await safeFetch(`${API_BASE}/reverse?${params.toString()}`, {
    method: 'GET',
    headers: buildAuthHeaders({ json: true }),
  });

  if (!response.ok) {
    throw await parseApiError(response, 'Could not look up that address.');
  }

  return response.json();
}
