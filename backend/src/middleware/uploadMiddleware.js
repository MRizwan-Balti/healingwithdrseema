import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Serverless hosts (Vercel) have a read-only disk except /tmp, and nothing persists.
// For real production use object storage (S3 / Cloudinary) — see README notes.
const defaultDir = process.env.VERCEL ? '/tmp/uploads' : path.resolve(__dirname, '../../uploads');
export const UPLOADS_DIR = path.resolve(env.uploadsDir || defaultDir);

try {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
} catch (e) {
  console.warn('[uploads] Could not create uploads directory:', e.message);
}

// Only these image types are accepted; the extension is derived from the
// DETECTED content type, never from the user's filename or mimetype.
const TYPES = {
  png:  { ext: '.png',  mime: 'image/png' },
  jpg:  { ext: '.jpg',  mime: 'image/jpeg' },
  webp: { ext: '.webp', mime: 'image/webp' },
};

export const detectImageType = (buf) => {
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.length >= 12 && buf.subarray(0, 4).toString() === 'RIFF' && buf.subarray(8, 12).toString() === 'WEBP') return 'webp';
  return null;
};

export const mimeForFilename = (name) => {
  const ext = path.extname(name).toLowerCase();
  if (ext === '.png') return 'image/png';
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.webp') return 'image/webp';
  return null;
};

// Files are held in memory (5 MB max), verified, then written under a random name.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 20 },
  fileFilter: (_req, file, cb) => {
    if (/^image\/(png|jpe?g|webp)$/.test(file.mimetype)) return cb(null, true);
    cb(new ApiError(400, 'Only PNG, JPG or WEBP images are allowed.'));
  },
});

/**
 * Use as: uploadImage('receipt')  → multer + magic-byte check + safe save.
 * Sets req.file.savedName and req.file.publicUrl ("/uploads/<random>.<ext>").
 */
export const uploadImage = (field, prefix = 'receipt') => [
  upload.single(field),
  (req, _res, next) => {
    if (!req.file) return next();
    const kind = detectImageType(req.file.buffer);
    if (!kind) return next(new ApiError(400, 'That file is not a valid PNG, JPG or WEBP image.'));
    const name = `${prefix}-${crypto.randomBytes(16).toString('hex')}${TYPES[kind].ext}`;
    fs.writeFile(path.join(UPLOADS_DIR, name), req.file.buffer, { mode: 0o640 }, (err) => {
      if (err) return next(new ApiError(500, 'Could not store the uploaded file.'));
      req.file.savedName = name;
      req.file.publicUrl = `/uploads/${name}`;
      req.file.buffer = undefined; // free memory
      next();
    });
  },
];

// Backwards-compatible names used by existing routes
export const uploadReceipt = { single: (field) => uploadImage(field, 'receipt') };

const SAFE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{3,120}$/;

/** GET /uploads/:name — serves only whitelisted image types with locked-down headers. */
export const serveUpload = (req, res) => {
  const name = req.params.name;
  const mime = SAFE_NAME.test(name) ? mimeForFilename(name) : null;
  if (!mime) return res.status(404).end();
  const full = path.join(UPLOADS_DIR, path.basename(name));
  res.set({
    'Content-Type': mime,
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; sandbox",
    'Cross-Origin-Resource-Policy': 'cross-origin',
    'Cache-Control': 'private, max-age=3600',
    'Content-Disposition': 'inline',
  });
  res.sendFile(full, { dotfiles: 'deny' }, (err) => {
    if (err && !res.headersSent) res.status(404).end();
  });
};
