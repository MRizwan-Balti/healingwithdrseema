import mongoose from 'mongoose';
import { env } from './env.js';

const MONGOOSE_OPTIONS = {
  serverSelectionTimeoutMS: 10_000,
  socketTimeoutMS: 45_000,
  maxPoolSize: process.env.VERCEL ? 5 : 20, // small pool per serverless instance
  minPoolSize: process.env.VERCEL ? 0 : 2,  // keep warm connections on long-lived servers
  maxIdleTimeMS: 60_000,
  retryWrites: true,
};

mongoose.set('strictQuery', true);

mongoose.connection.on('connected', () => {
  const isAtlas = mongoose.connection.host?.includes('mongodb.net');
  console.log(`[db] Connected to MongoDB${isAtlas ? ' Atlas' : ''} (db="${mongoose.connection.name}")`);
});
mongoose.connection.on('disconnected', () => console.warn('[db] MongoDB disconnected.'));
mongoose.connection.on('error', (err) => console.error('[db] MongoDB error:', err.message));

let connecting = null;

export const isDBConnected = () => mongoose.connection.readyState === 1;

/**
 * Idempotent. Concurrent callers share one in-flight connection promise, which makes
 * it safe to `await connectDB()` on every request in a serverless cold start.
 */
export function connectDB() {
  if (mongoose.connection.readyState === 1) return Promise.resolve();
  if (connecting) return connecting;
  if (!env.mongoUri) return Promise.reject(new Error('[db] MONGODB_URI is not defined.'));

  connecting = mongoose.connect(env.mongoUri, MONGOOSE_OPTIONS)
    .then(() => undefined)
    .catch((err) => {
      console.error('[db] Failed to connect to MongoDB:', err.message);
      throw err;
    })
    .finally(() => { connecting = null; });
  return connecting;
}

/** Express middleware: wait for the DB before touching any model. */
export const ensureDb = async (_req, _res, next) => {
  try {
    await connectDB();
    next();
  } catch (e) {
    next(Object.assign(new Error('Database unavailable.'), { status: 503 }));
  }
};
