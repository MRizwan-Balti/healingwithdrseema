// Base URL of the API, e.g. https://your-api.example.com/api  (no trailing slash)
const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/+$/, '');
export const API_BASE = BASE;
// Origin of the backend (for /uploads/... receipt images)
export const BACKEND_ORIGIN = BASE.replace(/\/api$/, '');

const TOKEN_KEY = 'gb_token';
const REQUEST_TIMEOUT_MS = 25000; // mobile networks can stall; fail clearly instead of hanging forever

/**
 * Login token storage. We keep a Bearer token IN ADDITION to the HttpOnly cookie because mobile
 * browsers (iOS Safari, Chrome on Android) block cross-site cookies when the site and the API
 * live on different domains. If you serve the site and API from the SAME domain you can delete
 * this and rely on the cookie alone (see README).
 */
export const tokenStore = {
  get() {
    try { return localStorage.getItem(TOKEN_KEY) || null; } catch { return null; }
  },
  set(token) {
    try { localStorage.setItem(TOKEN_KEY, token); } catch { /* private mode: cookie still works on same-site */ }
  },
  clear() {
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem('gb_user'); // legacy: used to store the whole user profile
    } catch { /* ignore */ }
  },
};

/**
 * Guests get a secret key when they create a booking. It lives only for this browser tab
 * session and is sent with every request about THAT appointment (see the backend's access check).
 */
export const bookingKeys = {
  set(id, key) { try { if (id && key) sessionStorage.setItem(`bk:${id}`, key); } catch { /* ignore */ } },
  get(id) { try { return id ? sessionStorage.getItem(`bk:${id}`) : null; } catch { return null; } },
};

const OBJECT_ID = /[a-f\d]{24}/i;

function appointmentIdFor(path, body) {
  const fromPath = /^\/(?:appointments|payments)\/([a-f\d]{24})(?:\/|$)/i.exec(path.split('?')[0]);
  if (fromPath) return fromPath[1];
  let fromBody;
  if (body instanceof FormData) fromBody = body.get('appointmentId');
  else if (body && typeof body === 'object') fromBody = body.appointmentId;
  return typeof fromBody === 'string' && OBJECT_ID.test(fromBody) ? fromBody : null;
}

export async function api(path, { method = 'GET', body } = {}) {
  const isFormData = body instanceof FormData;
  const headers = {};
  if (!isFormData && body) headers['Content-Type'] = 'application/json';

  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token.replace(/^["']|["']$/g, '').trim()}`;

  const bookingKey = bookingKeys.get(appointmentIdFor(path, body));
  if (bookingKey) headers['X-Booking-Key'] = bookingKey;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      credentials: 'include',
      headers,
      body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
      signal: controller.signal,
    });
  } catch (e) {
    throw new Error(
      e?.name === 'AbortError'
        ? 'The server is taking too long to respond. Please check your connection and try again.'
        : 'Cannot reach the server. Please check your internet connection and try again.'
    );
  } finally {
    clearTimeout(timer);
  }

  let data = null;
  try { data = await res.json(); } catch { /* empty or non-JSON body */ }
  if (!res.ok) {
    const err = new Error(data?.message || 'Something went wrong. Please try again.');
    err.status = res.status;
    err.errors = data?.errors;
    throw err;
  }
  return data;
}

export const qs = (params = {}) => {
  const p = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== '' && v !== undefined && v !== null) p.set(k, v); });
  const s = p.toString();
  return s ? `?${s}` : '';
};
