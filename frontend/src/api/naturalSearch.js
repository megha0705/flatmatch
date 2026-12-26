import { getToken, isTokenExpired, notifySessionExpired } from './auth';
import { buildAuthHeaders, safeFetch } from './client';

const API_URL = '/api/search/natural';

/**
 * Sends a natural-language query to the backend AI filter extractor.
 * On AI/LLM failures it returns structured fallback metadata so manual
 * filters stay usable; authentication failures clear an expired session.
 */
export async function searchListingsNatural(
  query,
  { page = 0, size = 9, sort = 'newest', direction = 'desc', previewOnly = false } = {}
) {
  const trimmed = String(query || '').trim();
  if (trimmed.length < 3) {
    const err = new Error('Please type at least 3 characters describing your ideal room or flatmate.');
    err.status = 400;
    err.code = 'INVALID_QUERY';
    err.fallbackToManual = true;
    throw err;
  }

  const token = getToken();
  if (!token) {
    const err = new Error(
      'Please sign in to use AI search, or use the manual filters below.'
    );
    err.status = 401;
    err.code = 'UNAUTHENTICATED';
    err.fallbackToManual = true;
    throw err;
  }
  if (isTokenExpired(token)) {
    notifySessionExpired();
    const err = new Error(
      'Your session has expired. Please sign in again, or use the manual filters below.'
    );
    err.status = 401;
    err.code = 'SESSION_EXPIRED';
    err.fallbackToManual = true;
    throw err;
  }

  const headers = buildAuthHeaders({ json: true });

  const response = await safeFetch(API_URL, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      query: trimmed,
      page: Math.max(0, Number(page) || 0),
      size: Math.min(Math.max(1, Number(size) || 9), 50),
      sort,
      direction,
      previewOnly: Boolean(previewOnly),
    }),
  });

  if (!response.ok) {
    let payload = null;
    try {
      const text = await response.text();
      if (text) payload = JSON.parse(text);
    } catch {
      payload = null;
    }

    if (response.status === 401 || response.status === 403) {
      notifySessionExpired();
    }

    const fallbackMsg =
      response.status === 401 || response.status === 403
        ? 'Your session has expired. Please sign in again, or use the manual filters below.'
        : response.status === 429
        ? 'Too many AI searches right now. Please wait a moment or use manual filters.'
        : response.status === 504
          ? 'AI search timed out. You can continue using the manual filters below.'
          : response.status === 503
            ? 'AI search is currently unavailable. You can continue using the manual filters below.'
            : 'Could not interpret that search right now. Try rephrasing or use manual filters.';

    const message = (response.status === 401 || response.status === 403)
      ? fallbackMsg
      : (payload && (payload.message || payload.detail || payload.error)) || fallbackMsg;
    const err = new Error(message);
    err.status = response.status;
    err.code = payload?.code || 'AI_ERROR';
    err.fallbackToManual = payload?.fallbackToManual !== false;
    throw err;
  }

  return response.json();
}
