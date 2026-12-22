import { getToken, isTokenExpired, notifySessionExpired } from './auth';
import { buildAuthHeaders, safeFetch } from './client';

const API_URL = '/api/search/natural';

/**
 * Sends a natural-language query to the backend AI filter extractor.
 * Never logs the user out or throws opaque errors on AI/LLM failures —
 * instead returns structured fallback metadata so manual filters stay usable.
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
  let headers = { 'Content-Type': 'application/json' };
  if (token) {
    if (isTokenExpired(token)) {
      notifySessionExpired();
    } else {
      headers = buildAuthHeaders({ json: true });
    }
  }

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

    const fallbackMsg =
      response.status === 429
        ? 'Too many AI searches right now. Please wait a moment or use manual filters.'
        : response.status === 504
          ? 'AI search timed out. You can continue using the manual filters below.'
          : response.status === 503
            ? 'AI search is currently unavailable. You can continue using the manual filters below.'
            : 'Could not interpret that search right now. Try rephrasing or use manual filters.';

    const message =
      (payload && (payload.message || payload.detail || payload.error)) || fallbackMsg;
    const err = new Error(message);
    err.status = response.status;
    err.code = payload?.code || 'AI_ERROR';
    err.fallbackToManual = payload?.fallbackToManual !== false;
    throw err;
  }

  return response.json();
}
