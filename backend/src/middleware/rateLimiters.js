import rateLimit from 'express-rate-limit';

const make = (windowMs, limit, message) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message },
  });

export const globalLimiter  = make(15 * 60 * 1000, 600, 'Too many requests. Please try again later.');
export const authLimiter    = make(15 * 60 * 1000, 20,  'Too many attempts. Please try again in a few minutes.');
export const trackLimiter   = make(15 * 60 * 1000, 20,  'Too many lookups. Please try again later.');
export const bookingLimiter = make(60 * 60 * 1000, 30,  'Too many booking requests. Please try again later.');
export const uploadLimiter  = make(60 * 60 * 1000, 20,  'Too many uploads. Please try again later.');

// Per-ACCOUNT brute-force limiter (in addition to the per-IP one): blocks distributed
// password guessing against one email. Only failed attempts count.
export const loginAccountLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => `login:${String(req.body?.email || '').toLowerCase().slice(0, 120) || 'none'}`,
  validate: { keyGeneratorIpFallback: false },
  message: { success: false, message: 'Too many failed attempts for this account. Please try again later.' },
});
