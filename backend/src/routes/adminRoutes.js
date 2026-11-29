import { Router } from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validateRequest.js';
import { uploadImage } from '../middleware/uploadMiddleware.js';
import { verificationSchema } from '../validators/therapistValidators.js';
import { adminAppointmentUpdateSchema, decisionSchema, userStatusSchema } from '../validators/appointmentValidators.js';
import * as c from '../controllers/adminController.js';

const router = Router();
router.use(protect, requireRole('admin'));

router.get('/stats', c.stats);
router.get('/users', c.listUsers);
router.patch('/users/:id/status', validate(userStatusSchema), c.setUserStatus);
router.get('/therapists', c.listTherapists);
router.patch('/therapists/:id/verification', validate(verificationSchema), c.setVerification);
router.get('/appointments', c.listAppointments);
router.patch('/appointments/:id', validate(adminAppointmentUpdateSchema), c.updateAppointmentStatus);
router.get('/payments', c.listPayments);
router.patch('/payments/:id', validate(decisionSchema), c.decidePayment);
router.get('/refunds', c.listRefunds);
// Refund slip: image only, magic-byte checked, random filename (same hardened uploader as receipts)
router.patch('/refunds/:id', ...uploadImage('receipt', 'refund'), validate(decisionSchema), c.decideRefund);
router.get('/audit-logs', c.auditLogs);
router.get('/support', c.supportRequests);

export default router;
