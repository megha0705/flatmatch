import { getToken, isTokenExpired, notifySessionExpired } from './auth';
import { buildAuthHeaders, parseApiError, safeFetch } from './client';

const API_BASE = '/api/listings';

/**
 * Create a new listing
 * Backend: POST /api/listings (multipart/form-data: "listing" JSON + optional "photos")
 */
export async function createListing(listingData, photoFiles = []) {
  const token = getToken();
  if (!token) {
    const err = new Error('Please sign in to create a listing.');
    err.status = 401;
    throw err;
  }

  const formData = new FormData();
  const listingBlob = new Blob([JSON.stringify(listingData)], { type: 'application/json' });
  formData.append('listing', listingBlob);

  if (photoFiles && photoFiles.length > 0) {
    photoFiles.forEach((file) => {
      formData.append('photos', file);
    });
  }

  const response = await safeFetch(API_BASE, {
    method: 'POST',
    headers: buildAuthHeaders({ json: false }),
    body: formData,
  });

  if (!response.ok) {
    throw await parseApiError(response, 'Failed to create listing.');
  }

  const data = await response.json();
  return { success: true, data };
}

/**
 * Search/Browse listings (public endpoint)
 * Backend: GET /api/listings
 */
export async function searchListings(criteria = {}, page = 0, size = 12, sort = 'newest', direction = 'desc') {
  const params = new URLSearchParams();
  if (criteria.city && criteria.city !== 'All') params.append('city', criteria.city);
  if (criteria.locality) params.append('locality', criteria.locality);
  if (criteria.minRent !== undefined && criteria.minRent !== null && criteria.minRent !== '') {
    params.append('minRent', criteria.minRent);
  }
  if (criteria.maxRent !== undefined && criteria.maxRent !== null && criteria.maxRent !== '') {
    params.append('maxRent', criteria.maxRent);
  }
  if (criteria.roomType && criteria.roomType !== 'ALL') params.append('roomType', criteria.roomType);
  if (criteria.furnishing && criteria.furnishing !== 'ALL') params.append('furnishing', criteria.furnishing);
  if (criteria.genderAllowed && criteria.genderAllowed !== 'ALL') params.append('genderAllowed', criteria.genderAllowed);
  if (criteria.availableBy) params.append('availableBy', criteria.availableBy);
  if (criteria.lat !== undefined && criteria.lat !== null && criteria.lng !== undefined && criteria.lng !== null) {
    params.append('lat', criteria.lat);
    params.append('lng', criteria.lng);
  }
  if (criteria.radiusKm !== undefined && criteria.radiusKm !== null && criteria.radiusKm !== '') {
    params.append('radiusKm', criteria.radiusKm);
  }
  if (criteria.useMyLocation !== undefined && criteria.useMyLocation !== null) {
    params.append('useMyLocation', String(Boolean(criteria.useMyLocation)));
  }
  if (criteria.diet) params.append('diet', criteria.diet);
  if (criteria.smoking) params.append('smoking', criteria.smoking);
  if (criteria.drinking) params.append('drinking', criteria.drinking);
  if (criteria.sleepSchedule) params.append('sleepSchedule', criteria.sleepSchedule);
  if (criteria.minCleanliness !== undefined && criteria.minCleanliness !== null && criteria.minCleanliness !== '') {
    params.append('minCleanliness', criteria.minCleanliness);
  }
  if (criteria.maxNoiseLevel !== undefined && criteria.maxNoiseLevel !== null && criteria.maxNoiseLevel !== '') {
    params.append('maxNoiseLevel', criteria.maxNoiseLevel);
  }
  if (criteria.guests) params.append('guests', criteria.guests);
  if (criteria.workMode) params.append('workMode', criteria.workMode);
  if (criteria.occupation) params.append('occupation', criteria.occupation);
  if (criteria.hostGender) params.append('hostGender', criteria.hostGender);

  params.append('page', Math.max(0, Number(page) || 0));
  params.append('size', Math.min(Math.max(1, Number(size) || 12), 50));
  if (sort) params.append('sort', sort);
  if (direction) params.append('direction', direction);

  const token = getToken();
  let headers = {};
  if (token) {
    if (isTokenExpired(token)) {
      notifySessionExpired();
    } else {
      headers = buildAuthHeaders({ json: false });
    }
  }

  const response = await safeFetch(`${API_BASE}?${params.toString()}`, {
    method: 'GET',
    headers,
  });

  if (!response.ok) {
    throw await parseApiError(response, `Failed to load listings (${response.status}).`);
  }

  const data = await response.json();
  return { success: true, ...data };
}

/**
 * Fetch full details for a single listing (requires JWT)
 * Backend: GET /api/listings/{id}
 */
export async function getListingById(id) {
  const token = getToken();
  if (!token) {
    const err = new Error('Please sign in to view full room details.');
    err.status = 401;
    throw err;
  }

  const response = await safeFetch(`${API_BASE}/${encodeURIComponent(id)}`, {
    method: 'GET',
    headers: buildAuthHeaders({ json: false }),
  });

  if (!response.ok) {
    throw await parseApiError(
      response,
      response.status === 404
        ? 'This room listing is no longer available.'
        : response.status === 401
          ? 'Your session has expired. Please sign in again.'
          : `Failed to fetch listing details (${response.status}).`
    );
  }

  return response.json();
}

/**
 * Get listings created by current user
 * Backend: GET /api/listings/mine
 */
export async function getMyListings(page = 0, size = 20) {
  const token = getToken();
  if (!token) {
    const err = new Error('Please sign in to view your listings.');
    err.status = 401;
    throw err;
  }

  const response = await safeFetch(`${API_BASE}/mine?page=${page}&size=${size}`, {
    method: 'GET',
    headers: buildAuthHeaders({ json: true }),
  });

  if (!response.ok) {
    throw await parseApiError(
      response,
      response.status === 401
        ? 'Your session has expired. Please sign in again.'
        : `Failed to load your listings (${response.status}).`
    );
  }

  const data = await response.json();
  return { success: true, ...data };
}

/**
 * Update listing details
 * Backend: PUT /api/listings/{id}
 */
export async function updateListing(id, listingData) {
  const token = getToken();
  if (!token) {
    const err = new Error('Please sign in to update this listing.');
    err.status = 401;
    throw err;
  }

  const response = await safeFetch(`${API_BASE}/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: buildAuthHeaders({ json: true }),
    body: JSON.stringify(listingData),
  });

  if (!response.ok) {
    throw await parseApiError(response, 'Failed to update listing.');
  }

  const data = await response.json();
  return { success: true, data };
}

/**
 * Update listing status
 * Backend: PATCH /api/listings/{id}/status (body: ListingStatus enum string "ACTIVE" | "FILLED" | "PAUSED")
 */
export async function updateListingStatus(id, status) {
  const token = getToken();
  if (!token) {
    const err = new Error('Please sign in to update listing status.');
    err.status = 401;
    throw err;
  }

  const response = await safeFetch(`${API_BASE}/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    headers: buildAuthHeaders({ json: true }),
    body: JSON.stringify(status),
  });

  if (!response.ok) {
    throw await parseApiError(response, 'Failed to update listing status.');
  }

  const data = await response.json();
  return { success: true, data };
}

/**
 * Delete a listing
 * Backend: DELETE /api/listings/{id}
 */
export async function deleteListing(id) {
  const token = getToken();
  if (!token) {
    const err = new Error('Please sign in to delete a listing.');
    err.status = 401;
    throw err;
  }

  const response = await safeFetch(`${API_BASE}/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: buildAuthHeaders({ json: true }),
  });

  if (!response.ok && response.status !== 204) {
    throw await parseApiError(response, 'Failed to delete listing.');
  }

  return { success: true };
}

/**
 * Add photos to an existing listing
 * Backend: POST /api/listings/{id}/photos
 */
export async function addListingPhotos(id, files = []) {
  const formData = new FormData();
  files.forEach((f) => formData.append('photos', f));

  const response = await safeFetch(`${API_BASE}/${encodeURIComponent(id)}/photos`, {
    method: 'POST',
    headers: buildAuthHeaders({ json: false }),
    body: formData,
  });

  if (!response.ok) {
    throw await parseApiError(response, 'Failed to upload photos.');
  }

  return response.json();
}

/**
 * Delete a photo from an existing listing
 * Backend: DELETE /api/listings/{id}/photos/{photoId}
 */
export async function deleteListingPhoto(id, photoId) {
  const response = await safeFetch(
    `${API_BASE}/${encodeURIComponent(id)}/photos/${encodeURIComponent(photoId)}`,
    {
      method: 'DELETE',
      headers: buildAuthHeaders({ json: true }),
    }
  );

  if (!response.ok) {
    throw await parseApiError(response, 'Failed to remove photo.');
  }

  return response.json();
}
