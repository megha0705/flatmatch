// API service for Flatmate Finder (roomie.)
const API_BASE = '/api/auth';
export const SESSION_EXPIRED_EVENT = 'roomie:session-expired';

function toFormData(data) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(data)) {
    if (value !== undefined && value !== null) {
      params.append(key, value);
    }
  }
  return params;
}

async function postForm(path, data, fallbackError) {
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: toFormData(data),
    });
  } catch {
    const err = new Error('Cannot reach the server. Please check your connection and try again.');
    err.status = 0;
    throw err;
  }

  if (!response.ok) {
    const errText = await response.text();
    let errorMsg = fallbackError;

    if (!errText && [500, 502, 503, 504].includes(response.status)) {
      errorMsg = 'Server is not running or unreachable. Please start the backend and try again.';
    } else if (errText) {
      try {
        const json = JSON.parse(errText);
        const genericHttpError = ['Unauthorized', 'Bad Request', 'Forbidden', 'Not Found'].includes(json.error);
        errorMsg = json.message || json.detail || (json.error && !genericHttpError ? json.error : fallbackError) || fallbackError;
      } catch {
        errorMsg = errText || `${fallbackError} (Error ${response.status})`;
      }
    }

    const err = new Error(errorMsg);
    err.status = response.status;
    throw err;
  }

  return response;
}

/**
 * Decode JWT payload expiration timestamp in milliseconds, or null if unavailable.
 */
export function getTokenExpiryMs(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const payload = JSON.parse(atob(padded));
    if (typeof payload.exp === 'number' && Number.isFinite(payload.exp)) {
      return payload.exp * 1000;
    }
    return null;
  } catch {
    return null;
  }
}

export function isTokenExpired(token) {
  if (!token) return true;
  const expiryMs = getTokenExpiryMs(token);
  if (expiryMs === null) return true;
  return Date.now() >= expiryMs;
}

// Token management in localStorage
export const getToken = () => localStorage.getItem('roomie_token');
export const setToken = (token) => localStorage.setItem('roomie_token', token);
export const removeToken = () => localStorage.removeItem('roomie_token');

export const getCurrentUser = () => {
  const userJson = localStorage.getItem('roomie_user');
  try {
    return userJson ? JSON.parse(userJson) : null;
  } catch {
    return null;
  }
};

export const setCurrentUser = (user) => {
  localStorage.setItem('roomie_user', JSON.stringify(user));
};

export const removeCurrentUser = () => {
  localStorage.removeItem('roomie_user');
};

/**
 * Clear auth token, user info, and cached user data.
 */
export function logoutUser() {
  removeToken();
  removeCurrentUser();
  localStorage.removeItem('roomie_user_profile');
  localStorage.removeItem('roomie_user_preferences');
}

export function notifySessionExpired() {
  logoutUser();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT));
  }
}

/**
 * Register a new user
 * Spring Backend: POST /api/auth/register (params: email, password) -> String
 */
export async function registerUser(email, password) {
  const response = await postForm('/register', { email, password }, 'Registration failed');
  const message = await response.text();
  return { success: true, message };
}

/**
 * Verify OTP
 * Spring Backend: POST /api/auth/verify-otp (params: email, otp) -> MessageResponse
 */
export async function verifyOtp(email, otp) {
  const response = await postForm('/verify-otp', { email, otp }, 'Invalid or expired OTP code');
  const data = await response.json();
  return { success: true, message: data.message || 'Email verified successfully!' };
}

/**
 * Resend OTP
 * Spring Backend: POST /api/auth/resend-otp (params: email) -> MessageResponse
 */
export async function resendOtp(email) {
  const response = await postForm('/resend-otp', { email }, 'Failed to resend OTP');
  const data = await response.json();
  return { success: true, message: data.message || 'New code sent!' };
}

/**
 * Log In
 * Spring Backend: POST /api/auth/login (params: email, password) -> JWT token string
 */
export async function loginUser(email, password) {
  const response = await postForm('/login', { email, password }, 'Invalid email or password');
  const token = await response.text();

  setToken(token);
  const user = {
    email,
    name: email.split('@')[0],
    isVerified: true,
    lastLogin: new Date().toISOString(),
  };
  setCurrentUser(user);

  return { success: true, token, user };
}

/**
 * Check backend connection status
 */
export async function checkBackendHealth() {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2000);
    const res = await fetch('/api/listings?page=0&size=1', {
      method: 'GET',
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    return res.status < 500;
  } catch {
    return false;
  }
}
