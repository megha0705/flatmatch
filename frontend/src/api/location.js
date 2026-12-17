import { getToken } from './auth';
import { buildAuthHeaders, parseApiError, safeFetch } from './client';

const API_BASE = '/api/location';

export async function getLocationSetup() {
  const token = getToken();
  if (!token) {
    const err = new Error('Please sign in to view your location settings.');
    err.status = 401;
    throw err;
  }

  const response = await safeFetch(`${API_BASE}/me`, {
    method: 'GET',
    headers: buildAuthHeaders({ json: true }),
  });

  if (!response.ok) {
    throw await parseApiError(response, 'Failed to load location settings.');
  }

  return response.json();
}

export async function saveLocationSetup(payload) {
  const token = getToken();
  if (!token) {
    const err = new Error('Please sign in to save your location settings.');
    err.status = 401;
    throw err;
  }

  const response = await safeFetch(`${API_BASE}/me`, {
    method: 'PUT',
    headers: buildAuthHeaders({ json: true }),
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw await parseApiError(response, 'Failed to save location settings.');
  }

  return response.json();
}

export async function skipLocationSetup(lookingFor = null) {
  const token = getToken();
  if (!token) {
    const err = new Error('Please sign in to continue.');
    err.status = 401;
    throw err;
  }

  const query = lookingFor ? `?lookingFor=${encodeURIComponent(lookingFor)}` : '';
  const response = await safeFetch(`${API_BASE}/me/skip${query}`, {
    method: 'POST',
    headers: buildAuthHeaders({ json: true }),
  });

  if (!response.ok) {
    throw await parseApiError(response, 'Failed to skip location setup.');
  }

  return response.json();
}
