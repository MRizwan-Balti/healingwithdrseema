import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import appleSignin from 'apple-signin-auth';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendPasswordResetEmail } from '../services/notificationService.js';

const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;

const cookieOptions = () => ({
  httpOnly: true,
  secure: env.cookieSecure,
  sameSite: env.cookieSameSite,
  maxAge: SEVEN_DAYS,
  path: '/',
});

const signToken = (user) =>
  jwt.sign({ sub: user._id.toString(), tv: user.tokenVersion || 0 }, env.jwtSecret, {
    algorithm: 'HS256',
    expiresIn: env.jwtExpiresIn,
  });

const setAuthCookie = (res, user) => {
  const token = signToken(user);
  res.cookie('token', token, cookieOptions());
  return token;
};

const sha256 = (v) => crypto.createHash('sha256').update(v).digest('hex');
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 12);
const cleanName = (n, fallback) => String(n || fallback || 'User').trim().slice(0, 100) || 'User';

const respond = (res, user, status = 200) => {
  const token = setAuthCookie(res, user);
  res.status(status).json({ success: true, token, user: user.toSafe() });
};

/** Find-or-create for a provider that ALREADY proved ownership of a verified email. */
async function loginVerifiedSocial({ provider, providerId, email, name }) {
  let user = await User.findOne({ email });
  if (!user) {
    user = await User.create({
      name: cleanName(name, email.split('@')[0]),
      email,
      authProvider: provider,
      providerId,
      role: 'patient', // social sign-up can only ever create patients
      emailVerified: true,
      accountStatus: 'active',
    });
    return user;
  }
  if (user.accountStatus !== 'active') throw new ApiError(403, 'This account is not active. Please contact support.');
  if (!user.emailVerified) {
    // Pre-hijack defence: a local account that never verified this email may have been created by
    // someone else. The real owner has now proven ownership, so drop any password set before that
    // and sign out every older session. (They can set a new password via "Forgot password".)
    await User.updateOne(
      { _id: user._id },
      { $unset: { passwordHash: 1, resetTokenHash: 1, resetTokenExpires: 1 }, $inc: { tokenVersion: 1 }, $set: { emailVerified: true } }
    );
    user = await User.findById(user._id);
  }
  if (!user.providerId) {
    user.providerId = providerId;
    await user.save();
  }
  return user;
}

// ── Register / login ─────────────────────────────────────────────────────────
export const register = asyncHandler(async (req, res) => {
  const { name, email, phone, password } = req.validated.body;
  if (await User.exists({ email })) throw new ApiError(409, 'An account with this email already exists.');
  const user = await User.create({
    name,
    email,
    phone,
    passwordHash: await bcrypt.hash(password, 12),
    role: 'patient', // public registration is strictly for patients
    accountStatus: 'active',
  });
  respond(res, user, 201);
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.validated.body;
  const user = await User.findOne({ email }).select('+passwordHash');
  // Always run bcrypt (even for unknown users / social-only accounts) to keep timing uniform.
  const ok = await bcrypt.compare(password, user?.passwordHash || DUMMY_HASH);
  if (!user || !user.passwordHash || !ok) throw new ApiError(401, 'Incorrect email or password.');
  if (user.accountStatus !== 'active') throw new ApiError(403, 'This account is not active. Please contact support.');
  respond(res, user);
});

// ── Google ───────────────────────────────────────────────────────────────────
// The frontend's custom "Continue with Google" button (useGoogleLogin) yields an ACCESS token;
// Google's <GoogleLogin/> button yields an ID token. Both are verified against OUR client id,
// so a token Google issued to some other app can never be replayed here.
let googleClient = null;
const isJwt = (t) => /^[\w-]+\.[\w-]+\.[\w-]+$/.test(t);

async function verifyGoogleToken(token) {
  if (isJwt(token)) {
    googleClient ||= new OAuth2Client(env.googleClientId);
    const ticket = await googleClient.verifyIdToken({ idToken: token, audience: env.googleClientId });
    const p = ticket.getPayload();
    return { sub: p.sub, email: p.email, emailVerified: p.email_verified === true, name: p.name || p.given_name };
  }
  // Access token: ask Google who it was issued to and for whom.
  const signal = AbortSignal.timeout(6000);
  const info = await fetch(`https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(token)}`, { signal });
  if (!info.ok) throw new Error('tokeninfo rejected token');
  const t = await info.json();
  if (t.aud !== env.googleClientId && t.azp !== env.googleClientId) throw new Error('token was issued to a different app');
  if (Number(t.expires_in) <= 0) throw new Error('token expired');
  let name;
  try {
    const u = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', { headers: { Authorization: `Bearer ${token}` }, signal });
    if (u.ok) name = (await u.json()).name;
  } catch { /* name is optional */ }
  return { sub: t.sub, email: t.email, emailVerified: t.email_verified === true || t.email_verified === 'true', name };
}

export const googleLogin = asyncHandler(async (req, res) => {
  const credential = req.body?.credential;
  if (typeof credential !== 'string' || credential.length < 20 || credential.length > 4096) {
    throw new ApiError(400, 'Google credential token is required.');
  }
  if (!env.googleClientId) throw new ApiError(503, 'Google sign-in is not configured on the server.');

  let g;
  try {
    g = await verifyGoogleToken(credential);
  } catch {
    throw new ApiError(401, 'Invalid or expired Google token. Please try signing in again.');
  }
  if (!g.email || !g.emailVerified) throw new ApiError(401, 'Your Google email address is not verified.');

  const user = await loginVerifiedSocial({
    provider: 'google',
    providerId: g.sub,
    email: g.email.trim().toLowerCase(),
    name: g.name,
  });
  respond(res, user);
});

// ── Apple ────────────────────────────────────────────────────────────────────
export const appleAuth = asyncHandler(async (req, res) => {
  const { id_token: idToken, name } = req.body || {};
  if (typeof idToken !== 'string' || idToken.length < 20 || idToken.length > 8192) {
    throw new ApiError(400, 'Apple ID token is required.');
  }
  if (!env.appleClientId) throw new ApiError(503, 'Apple sign-in is not configured on the server.');

  let apple;
  try {
    apple = await appleSignin.verifyIdToken(idToken, { audience: env.appleClientId }); // expiry IS enforced
  } catch {
    throw new ApiError(401, 'Invalid or expired Apple token.');
  }
  const verified = apple.email_verified === true || apple.email_verified === 'true';
  if (!apple.email || !verified) throw new ApiError(401, 'Your Apple email address is not verified.');

  const user = await loginVerifiedSocial({
    provider: 'apple',
    providerId: apple.sub,
    email: apple.email.trim().toLowerCase(),
    name,
  });
  respond(res, user);
});

// The old endpoint trusted an email address sent by the browser (anyone could log in as anyone,
// including the admin). It is permanently disabled; use /auth/google or /auth/apple.
export const socialLogin = (_req, res) => {
  res.status(410).json({ success: false, message: 'This sign-in method is no longer available.' });
};

// ── Session ──────────────────────────────────────────────────────────────────
export const logout = (_req, res) => {
  res.clearCookie('token', { ...cookieOptions(), maxAge: undefined });
  res.json({ success: true });
};

export const me = asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user.toSafe() });
});

export const updateProfile = asyncHandler(async (req, res) => {
  Object.assign(req.user, req.validated.body); // schema only allows name and phone
  await req.user.save();
  res.json({ success: true, user: req.user.toSafe() });
});

// ── Password reset ───────────────────────────────────────────────────────────
export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.validated.body;
  const user = await User.findOne({ email });
  if (user && user.accountStatus === 'active') {
    const token = crypto.randomBytes(32).toString('hex');
    user.resetTokenHash = sha256(token);
    user.resetTokenExpires = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();
    const sending = sendPasswordResetEmail(user.email, `${env.clientUrl.replace(/\/$/, '')}/reset-password?token=${token}`)
      .catch((e) => console.error('[auth] reset email failed:', e.message));
    // Don't make real accounts slower than unknown ones (user-enumeration timing),
    // except on serverless where work must finish before the response is sent.
    if (process.env.VERCEL) await sending;
  }
  res.json({ success: true, message: 'If that email is registered, a reset link has been sent.' });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.validated.body;
  const user = await User.findOne({
    resetTokenHash: sha256(token),
    resetTokenExpires: { $gt: new Date() },
  }).select('+passwordHash +resetTokenHash +resetTokenExpires');
  if (!user) throw new ApiError(400, 'This reset link is invalid or has expired.');
  user.passwordHash = await bcrypt.hash(password, 12);
  user.resetTokenHash = undefined;
  user.resetTokenExpires = undefined;
  user.tokenVersion = (user.tokenVersion || 0) + 1; // signs the user out everywhere
  await user.save();
  res.json({ success: true, message: 'Password updated. You can log in now.' });
});
