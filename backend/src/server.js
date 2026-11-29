import { env } from './config/env.js';
import app from './app.js';
import { connectDB } from './config/db.js';
import { releaseExpiredReservations } from './services/bookingService.js';

const isServerless = Boolean(process.env.VERCEL);

// Start connecting immediately so the first request does not pay the full cost.
connectDB().catch((err) => {
  console.error('[db] Could not connect to MongoDB:', err.message);
  if (!isServerless && process.env.NODE_ENV === 'production') process.exit(1);
});

if (!isServerless) {
  // Long-lived server (Render / Railway / VPS / local): background expiry job.
  const timer = setInterval(
    () => releaseExpiredReservations({ force: true }).catch((e) => console.error('[expiry]', e.message)),
    60_000
  );
  timer.unref();

  const PORT = env.port;
  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`[server] Healing With Seema API running on port ${PORT}`);
  });
  // Keep-alive tuned above typical proxy idle timeouts to avoid 502s.
  server.keepAliveTimeout = 65_000;
  server.headersTimeout = 66_000;
}
// On Vercel the runtime calls the exported app; expiry is triggered via /api/internal/expire-reservations.

export default app;
