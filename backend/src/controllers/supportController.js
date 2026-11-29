import { z } from 'zod';
import SupportRequest from '../models/SupportRequest.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const supportSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email('Please enter a valid email.'),
  subject: z.string().trim().min(3).max(150),
  message: z.string().trim().min(10, 'Please write at least 10 characters.').max(2000),
});

export const createSupportRequest = asyncHandler(async (req, res) => {
  const item = await SupportRequest.create(req.validated.body);
  const ref = `REF-FB-${Date.now().toString(36).toUpperCase()}-${item._id.toString().slice(-4).toUpperCase()}`;
  res.status(201).json({
    success: true,
    message: 'Your message and feedback have been received by Dr. Seema.',
    referenceId: ref,
    feedback: {
      name: item.name,
      email: item.email,
      subject: item.subject,
      createdAt: item.createdAt,
    },
  });
});
