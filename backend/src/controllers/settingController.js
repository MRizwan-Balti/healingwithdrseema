import Setting from '../models/Setting.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import AuditLog from '../models/AuditLog.js';

const FIELDS = 'easypaisaNumber easypaisaTitle jazzcashNumber jazzcashTitle raastIban raastTitle adminWhatsapp updatedAt';

// Tiny in-memory cache: this endpoint is hit by every checkout page. Cleared on every admin update.
let cache = null;
let cacheAt = 0;
const TTL = 60_000;

const load = async () => {
  if (cache && Date.now() - cacheAt < TTL) return cache;
  let doc = await Setting.findOne().select(FIELDS).lean();
  if (!doc) doc = (await Setting.create({})).toObject();
  cache = doc;
  cacheAt = Date.now();
  return doc;
};

// Public: patients need these account numbers to pay. Only the payment fields are returned.
export const getSettings = asyncHandler(async (_req, res) => {
  res.set('Cache-Control', 'public, max-age=30');
  res.json({ success: true, settings: await load() });
});

// Admin only (body is validated by settingsSchema → only known fields can be written).
export const updateSettings = asyncHandler(async (req, res) => {
  let settings = await Setting.findOne();
  if (!settings) settings = new Setting(req.validated.body);
  else settings.set(req.validated.body);
  await settings.save();
  cache = null;
  AuditLog.create({
    actorId: req.user._id, actorRole: req.user.role, action: 'settings.update',
    targetType: 'Setting', targetId: String(settings._id), metadata: { fields: Object.keys(req.validated.body) }, ipAddress: req.ip,
  }).catch(() => {});
  res.json({ success: true, message: 'Settings updated successfully!', settings });
});
