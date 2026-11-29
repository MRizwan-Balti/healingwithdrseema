import { env, isProd } from './env.js';

const clean = (u) => String(u || '').trim().replace(/\/$/, '');

export const ALLOWED_ORIGINS = new Set(
  [env.clientUrl, process.env.CLIENT_URL_STAGING].filter(Boolean).map(clean)
);

export const isAllowedOrigin = (origin) => {
  if (!origin) return false;
  const o = clean(origin);
  if (ALLOWED_ORIGINS.has(o)) return true;
  return !isProd && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o);
};
