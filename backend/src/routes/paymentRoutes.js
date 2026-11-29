import { Router } from 'express';
import { protect, optionalProtect } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validateRequest.js';
import { uploadLimiter } from '../middleware/rateLimiters.js';
import { uploadImage } from '../middleware/uploadMiddleware.js';
import { checkoutSchema, mockCompleteSchema, manualReceiptSchema } from '../validators/appointmentValidators.js';
import * as c from '../controllers/paymentController.js';

const router = Router();

router.post('/webhook', c.webhook); // provider callbacks only (501 until a provider is configured)
router.post('/checkout', optionalProtect, validate(checkoutSchema), c.checkout);
router.post('/process', c.processPayment); // permanently disabled (410)
router.post('/mock/complete', optionalProtect, validate(mockCompleteSchema), c.mockComplete); // dev only
router.post(
  '/upload-receipt',
  uploadLimiter,
  optionalProtect,
  ...uploadImage('receipt', 'receipt'),
  validate(manualReceiptSchema),
  c.uploadManualReceipt
);
router.get('/mine', protect, requireRole('patient'), c.myPayments);
router.get('/:id', protect, c.getPayment);

export default router;
