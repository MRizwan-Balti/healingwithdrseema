import crypto from 'crypto';

export const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function paginate(query) {
  const page = Math.min(10_000, Math.max(1, parseInt(query.page, 10) || 1));
  const limit = Math.min(50, Math.max(1, parseInt(query.limit, 10) || 20));
  return { page, limit, skip: (page - 1) * limit };
}

export const escapeHtml = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const DEFAULT_CLINIC_ADDRESS =
  'Dr. Seema Psychological Consultancy Clinic, Suite 402, Executive Healthcare Plaza, F-8 Markaz, Islamabad';

export const isObjectId = (v) => typeof v === 'string' && /^[a-f\d]{24}$/i.test(v);

/** Cryptographically random 6-digit ticket, e.g. SEM-483920-PK (the old one used Math.random). */
export const randomTicket = () => `SEM-${crypto.randomInt(100000, 1000000)}-PK`;

export const sha256 = (v) => crypto.createHash('sha256').update(String(v)).digest('hex');

export const timingSafeEqualHex = (a, b) => {
  const x = Buffer.from(String(a || ''), 'hex');
  const y = Buffer.from(String(b || ''), 'hex');
  return x.length > 0 && x.length === y.length && crypto.timingSafeEqual(x, y);
};

/**
 * Run non-critical work (emails, notifications) without delaying the HTTP response.
 * On serverless hosts the function may be frozen right after responding, so there we await it.
 */
export const background = async (fn) => {
  const p = Promise.resolve().then(fn).catch((e) => console.error('[background]', e.message));
  if (process.env.VERCEL) await p;
};

/** Only accept refund/receipt URLs that point at our own upload folder. */
export const isLocalUploadUrl = (u) => typeof u === 'string' && /^\/uploads\/[A-Za-z0-9][A-Za-z0-9._-]{3,120}$/.test(u);
