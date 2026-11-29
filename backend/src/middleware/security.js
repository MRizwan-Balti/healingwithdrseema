import { isAllowedOrigin } from '../config/cors.js';
import { ApiError } from '../utils/ApiError.js';

// ── NoSQL-injection guard ────────────────────────────────────────────────────
// Removes keys that start with "$" or contain "." from user-supplied objects so
// payloads such as { "email": { "$gt": "" } } can never reach a Mongo query.
const clean = (obj) => {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) { obj.forEach(clean); return obj; }
  for (const key of Object.keys(obj)) {
    if (key.startsWith('$') || key.includes('.')) delete obj[key];
    else clean(obj[key]);
  }
  return obj;
};

export const sanitizeInput = (req, _res, next) => {
  clean(req.body);
  clean(req.params);
  clean(req.query);
  next();
};

// ── CSRF guard (Origin check) ────────────────────────────────────────────────
// The auth cookie is SameSite=None in production (cross-site frontend), so a
// malicious site could make the browser send it. For state-changing requests that
// authenticate by COOKIE (no Authorization header), the Origin must be allowed.
const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);

export const csrfGuard = (req, _res, next) => {
  if (SAFE.has(req.method)) return next();
  const usesCookieAuth = Boolean(req.cookies?.token) && !req.headers.authorization;
  if (!usesCookieAuth) return next();
  const origin = req.get('origin') || (req.get('referer') ? new URL(req.get('referer'), 'http://x').origin : '');
  if (!isAllowedOrigin(origin)) return next(new ApiError(403, 'Request origin not allowed.'));
  next();
};

// Never let proxies/browsers cache authenticated or personal API responses.
export const noStore = (_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
};

// Short public cache for data that is the same for everyone.
export const publicCache = (seconds = 30) => (_req, res, next) => {
  res.set('Cache-Control', `public, max-age=${seconds}, stale-while-revalidate=${seconds * 2}`);
  next();
};

// ── Gzip for JSON responses (built-in zlib, no extra dependency) ─────────────
// Smaller payloads = noticeably faster on mobile networks. Only compresses bodies > 1 KB.
import zlib from 'zlib';

export const gzipJson = (req, res, next) => {
  const send = res.json.bind(res);
  res.json = (body) => {
    const accepts = /\bgzip\b/.test(req.headers['accept-encoding'] || '');
    const text = JSON.stringify(body);
    if (!accepts || text === undefined || text.length < 1024 || res.headersSent) return send(body);
    zlib.gzip(text, (err, buf) => {
      if (err) return send(body);
      res.set({ 'Content-Type': 'application/json; charset=utf-8', 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding' });
      res.set('Content-Length', String(buf.length));
      res.end(buf);
    });
    return res;
  };
  next();
};
