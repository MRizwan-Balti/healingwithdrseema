import { Router } from 'express';
import Notification from '../models/Notification.js';
import { protect } from '../middleware/authMiddleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
router.use(protect);

router.get('/', asyncHandler(async (req, res) => {
  const items = await Notification.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(30).lean();
  res.json({ success: true, items });
}));

router.patch('/read-all', asyncHandler(async (req, res) => {
  await Notification.updateMany({ userId: req.user._id, readAt: { $exists: false } }, { $set: { readAt: new Date() } });
  res.json({ success: true });
}));

export default router;
