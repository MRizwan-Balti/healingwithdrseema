import { Router } from 'express';
import { getSettings, updateSettings } from '../controllers/settingController.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validateRequest.js';
import { settingsSchema } from '../validators/appointmentValidators.js';

const router = Router();
router.get('/', getSettings); // public: checkout page shows where to send the payment
router.put('/', protect, requireRole('admin'), validate(settingsSchema), updateSettings);
export default router;
