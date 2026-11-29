import { Router } from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validateRequest.js';
import { listQuerySchema, profileUpdateSchema, availabilitySchema } from '../validators/therapistValidators.js';
import { publicCache } from '../middleware/security.js';
import * as c from '../controllers/therapistController.js';

const router = Router();
router.get('/', publicCache(30), validate(listQuerySchema, 'query'), c.listTherapists);

// "me" routes must be registered before "/:id"
router.get('/me/profile', protect, requireRole('therapist'), c.getMyProfile);
router.patch('/me/profile', protect, requireRole('therapist'), validate(profileUpdateSchema), c.updateMyProfile);
router.get('/me/availability', protect, requireRole('therapist'), c.listMyAvailability);
router.post('/me/availability', protect, requireRole('therapist'), validate(availabilitySchema), c.createMyAvailability);
router.delete('/me/availability/:id', protect, requireRole('therapist'), c.deleteMyAvailability);

router.get('/primary', publicCache(30), c.getPrimaryConsultant);
router.get('/:id', publicCache(30), c.getTherapist);
router.get('/:id/availability', c.getTherapistAvailability);
export default router;
