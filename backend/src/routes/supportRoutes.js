import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { validate } from '../middleware/validateRequest.js';
import { supportSchema, createSupportRequest } from '../controllers/supportController.js';

const limiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many messages. Please try again later.' },
});

const router = Router();
router.post('/', limiter, validate(supportSchema), createSupportRequest);
export default router;
