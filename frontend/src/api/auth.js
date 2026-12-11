// API service for Flatmate Finder (roomie.)
const API_BASE = '/api/auth';

// Convert object to URLSearchParams for Spring @RequestParam compatibility
function toFormData(data) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(data)) {
    if (value !== undefined && value !== null) {
      params.append(key, value);
    }
  }
  return params;
}

// Shared POST helper: sends form data, throws a readable error on failure
async function postForm(path, data, fallbackError) {
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: toFormData(data),
    });
  } catch {
    throw new Error('Cannot reach the server. Please check your connection and try again.');
  }

  if (!response.ok) {
    const errText = await response.text();

    // Vite proxy returns 500/502/504 with an empty body when Spring is not running
    if (!errText && [500, 502, 503, 504].includes(response.status)) {
      throw new Error('Server is not running. Please start the backend and try again.');
    }

    let errorMsg = fallbackError;
    try {
      const json = JSON.parse(errText);
      errorMsg = json.message || json.error || fallbackError;
    } catch {
      errorMsg = errText || `${fallbackError} (Error ${response.status})`;
    }
    throw new Error(errorMsg);
  }

  return response;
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
 * Log out: clear token and user
 */
export function logoutUser() {
  removeToken();
  removeCurrentUser();
}

/**
 * Check backend connection status
 */
export async function checkBackendHealth() {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2000);
    const res = await fetch(`${API_BASE}/login`, {
      method: 'OPTIONS',
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    return res.status < 500;
  } catch {
    return false;
  }
}