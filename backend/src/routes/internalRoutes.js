import { Router } from 'express';
import crypto from 'crypto';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { releaseExpiredReservations } from '../services/bookingService.js';

const router = Router();

// For serverless hosts: call this from a cron (Vercel Cron sends "Authorization: Bearer $CRON_SECRET").
router.get('/expire-reservations', asyncHandler(async (req, res) => {
  const given = Buffer.from((req.headers.authorization || '').replace(/^Bearer /i, ''));
  const want = Buffer.from(env.cronSecret || '');
  if (!want.length || given.length !== want.length || !crypto.timingSafeEqual(given, want)) {
    throw new ApiError(401, 'Unauthorized.');
  }
  const released = await releaseExpiredReservations({ force: true });
  res.json({ success: true, released });
}));

export default router;
