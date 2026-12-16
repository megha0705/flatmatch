import { getToken } from './auth';
import { buildAuthHeaders, parseApiError, safeFetch } from './client';

const API_BASE = '/api/profile';
const CACHED_PROFILE_KEY = 'roomie_user_profile';

export function getCachedProfile() {
  try {
    const raw = localStorage.getItem(CACHED_PROFILE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setCachedProfile(profile) {
  if (!profile) {
    localStorage.removeItem(CACHED_PROFILE_KEY);
    return;
  }
  localStorage.setItem(CACHED_PROFILE_KEY, JSON.stringify(profile));
}

export function clearCachedProfile() {
  localStorage.removeItem(CACHED_PROFILE_KEY);
}

/**
 * Fetch current user's profile
 * Backend: GET /api/profile/me
 * Returns: { success: true, exists: true, profile } or { success: true, exists: false, profile: null } on 404
 */
export async function getProfile() {
  const token = getToken();
  if (!token) {
    const err = new Error('Please sign in to view your profile.');
    err.status = 401;
    throw err;
  }

  const response = await safeFetch(`${API_BASE}/me`, {
    method: 'GET',
    headers: buildAuthHeaders({ json: true }),
  });

  if (response.status === 404) {
    clearCachedProfile();
    return { success: true, exists: false, profile: null };
  }

  if (!response.ok) {
    throw await parseApiError(
      response,
      response.status === 401
        ? 'Your session has expired. Please sign in again.'
        : 'Failed to load profile.'
    );
  }

  const data = await response.json();
  setCachedProfile(data);
  return { success: true, exists: true, profile: data };
}

/**
 * Create or update user profile
 * Backend: PUT /api/profile/me
 */
export async function saveProfile(profileData) {
  const token = getToken();
  if (!token) {
    const err = new Error('Please sign in to save your profile.');
    err.status = 401;
    throw err;
  }

  const payload = {
    name: profileData.name ? profileData.name.trim() : '',
    age: Number(profileData.age),
    gender: profileData.gender,
    city: profileData.city ? profileData.city.trim() : '',
    occupation: profileData.occupation,
    organization: profileData.organization ? profileData.organization.trim() : null,
    bio: profileData.bio ? profileData.bio.trim() : null,
    workLabel: profileData.workLabel ? profileData.workLabel.trim() : null,
    workLat:
      profileData.workLat !== undefined && profileData.workLat !== null && profileData.workLat !== ''
        ? Number(profileData.workLat)
        : null,
    workLng:
      profileData.workLng !== undefined && profileData.workLng !== null && profileData.workLng !== ''
        ? Number(profileData.workLng)
        : null,
  };

  if ((payload.workLat == null) !== (payload.workLng == null)) {
    payload.workLat = null;
    payload.workLng = null;
  }

  const response = await safeFetch(`${API_BASE}/me`, {
    method: 'PUT',
    headers: buildAuthHeaders({ json: true }),
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw await parseApiError(
      response,
      response.status === 401
        ? 'Your session has expired. Please sign in again.'
        : 'Failed to save profile.'
    );
  }

  const data = await response.json();
  setCachedProfile(data);
  return { success: true, profile: data };
}

/**
 * Upload profile photo
 * Backend: POST /api/profile/me/photo (multipart/form-data: part "photo")
 */
export async function uploadProfilePhoto(file) {
  const token = getToken();
  if (!token) {
    const err = new Error('Please sign in to upload a photo.');
    err.status = 401;
    throw err;
  }

  const formData = new FormData();
  formData.append('photo', file);

  const response = await safeFetch(`${API_BASE}/me/photo`, {
    method: 'POST',
    headers: buildAuthHeaders({ json: false }),
    body: formData,
  });

  if (!response.ok) {
    throw await parseApiError(response, 'Failed to upload profile photo.');
  }

  const data = await response.json();
  setCachedProfile(data);
  return { success: true, profile: data };
}

/**
 * Delete profile photo
 * Backend: DELETE /api/profile/me/photo
 */
export async function deleteProfilePhoto() {
  const token = getToken();
  if (!token) {
    const err = new Error('Please sign in to update your photo.');
    err.status = 401;
    throw err;
  }

  const response = await safeFetch(`${API_BASE}/me/photo`, {
    method: 'DELETE',
    headers: buildAuthHeaders({ json: true }),
  });

  if (!response.ok) {
    throw await parseApiError(response, 'Failed to remove profile photo.');
  }

  const data = await response.json();
  setCachedProfile(data);
  return { success: true, profile: data };
}
