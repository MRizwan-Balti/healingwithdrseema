import { ApiError } from '../utils/ApiError.js';

// Role is always read from the database user loaded by `protect`, never from the request.
export const requireRole = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(new ApiError(403, 'You do not have permission to do this.'));
  }
  next();
};
