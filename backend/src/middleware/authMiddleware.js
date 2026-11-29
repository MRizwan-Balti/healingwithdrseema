import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const extractToken = (req) => {
  const authHeader = req.headers.authorization;
  if (authHeader && /^Bearer /i.test(authHeader)) {
    const token = authHeader.slice(7).replace(/^["']|["']$/g, '').trim();
    return token || null;
  }
  return req.cookies?.token || null;
};

// Role is always read from the database user loaded by `protect`, never from the request.
export const requireRole = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(new ApiError(403, 'You do not have permission to do this.'));
  }
  next();
};

const verify = (token) => jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });

const loadUser = async (payload) => {
  const user = await User.findById(payload.sub);
  if (!user || user.accountStatus !== 'active') return null;
  // Tokens issued before a password reset / forced logout carry an older version.
  if ((payload.tv || 0) !== (user.tokenVersion || 0)) return null;
  return user;
};

export const protect = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req);
  if (!token) throw new ApiError(401, 'Please log in to continue.');
  let payload;
  try {
    payload = verify(token);
  } catch {
    throw new ApiError(401, 'Your session has expired. Please log in again.');
  }
  const user = await loadUser(payload);
  if (!user) throw new ApiError(401, 'This session is no longer valid. Please log in again.');
  req.user = user;
  next();
});

export const optionalProtect = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req);
  if (!token) return next();
  try {
    const user = await loadUser(verify(token));
    if (user) req.user = user;
  } catch {
    // Ignore invalid/expired token on optional routes
  }
  next();
});
