import fs from 'fs';
import path from 'path';
import { env } from '../config/env.js';
import { UPLOADS_DIR } from './uploadMiddleware.js';

export const notFound = (req, res) => {
  res.status(404).json({ success: false, message: 'Route not found.' });
};

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  let status = err.status || err.statusCode || 500;
  let message = err.message || 'Server error';

  if (err.name === 'CastError') { status = 400; message = 'Invalid identifier.'; }
  if (err.name === 'ValidationError' && err.errors) { status = 400; message = Object.values(err.errors).map((e) => e.message)[0]; }
  if (err.code === 11000) { status = 409; message = 'That record already exists or the slot was just taken.'; }
  if (err.type === 'entity.parse.failed') { status = 400; message = 'Malformed JSON in request body.'; }
  if (err.type === 'entity.too.large') { status = 413; message = 'Request body is too large.'; }
  if (err.name === 'MulterError') {
    status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    message = err.code === 'LIMIT_FILE_SIZE' ? 'File is too large (max 5 MB).' : 'Invalid file upload.';
  }
  // A failed request must not leave an orphan upload behind (disk-fill protection).
  if (req.file?.savedName) {
    fs.unlink(path.join(UPLOADS_DIR, path.basename(req.file.savedName)), () => {});
  }
  if (status >= 500) {
    console.error('[error]', err);
    // Unexpected failures get a generic message; deliberate ones (ApiError 501/503…) keep theirs.
    if (status === 500) message = 'Something went wrong on our side. Please try again.';
  }
  const body = { success: false, message };
  if (err.errors && Array.isArray(err.errors)) body.errors = err.errors;
  if (env.nodeEnv !== 'production' && status === 500) body.debug = err.message;
  res.status(status).json(body);
};
