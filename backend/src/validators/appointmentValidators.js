import { z } from 'zod';

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id.');

// Only http(s) links are accepted. z.string().url() alone also accepts "javascript:..." URLs.
export const httpUrl = z
  .string()
  .trim()
  .max(400)
  .refine((u) => /^https?:\/\/[^\s]+$/i.test(u), 'Enter a valid http(s) link.');

export const createAppointmentSchema = z.object({
  availabilityId: objectId,
  sessionType: z.enum(['online', 'clinic']),
  guestInfo: z.object({
    name: z.string().trim().min(2, 'Please enter patient name.').max(100).optional(),
    email: z.string().trim().toLowerCase().email('Please enter a valid email.').max(160).optional(),
    phone: z.string().trim().min(8, 'Please enter a valid phone number.').max(30).regex(/^[0-9+()\-\s]+$/, 'Please enter a valid phone number.').optional(),
    whatsappNumber: z.string().trim().max(30).optional(),
    isWhatsappSame: z.boolean().optional(),
  }).optional(),
  whatsappNotificationRequested: z.boolean().optional(),
  notes: z.string().trim().max(1000).optional(),
});

export const therapistStatusSchema = z.object({
  status: z.enum(['completed', 'no_show', 'cancelled_by_therapist']),
}).strict();

export const sessionDetailsSchema = z.object({
  meetingLink: httpUrl.optional().or(z.literal('')),
  instructions: z.string().trim().max(1000).optional(),
}).strict();

// Real payment gateways only. Card numbers / CVV are intentionally NOT accepted anywhere.
export const checkoutSchema = z.object({
  appointmentId: objectId,
  paymentMethod: z.enum(['jazzcash', 'easypaisa', 'raast', 'gateway', 'stripe', 'mock']).default('gateway'),
  walletDetails: z.object({
    walletType: z.string().trim().max(40).optional(),
    accountNumber: z.string().trim().max(30).optional(),
    accountTitle: z.string().trim().max(100).optional(),
  }).strict().optional(),
}).strict();

export const mockCompleteSchema = z.object({
  paymentId: objectId,
  outcome: z.enum(['success', 'failure']),
}).strict();

// Manual bank / wallet receipt upload (multipart form fields arrive as strings)
export const manualReceiptSchema = z.object({
  appointmentId: objectId,
  method: z.enum(['jazzcash', 'easypaisa', 'raast', 'bank']).default('easypaisa'),
  walletDetails: z.string().max(1000).optional(),
  amount: z.any().optional(), // ignored: the server always uses the appointment amount
}).passthrough();

// Admin schemas
export const adminAppointmentUpdateSchema = z.object({
  bookingStatus: z.enum(['pending_payment', 'pending_review', 'confirmed', 'completed', 'no_show', 'cancelled_by_patient', 'cancelled_by_therapist', 'expired']).optional(),
  sessionDetails: z.object({
    meetingLink: httpUrl.optional().or(z.literal('')),
    instructions: z.string().trim().max(1000).optional(),
    clinicAddress: z.string().trim().max(400).optional(),
  }).strict().optional(),
}).strict().refine((v) => v.bookingStatus || v.sessionDetails, 'Nothing to update.');

// Accepts "approve" / "reject" (also tolerates the legacy nested shape { decision: { decision: 'reject' } }).
export const decisionSchema = z.object({
  decision: z.preprocess((v) => (v && typeof v === 'object' ? v.decision : v), z.enum(['approve', 'reject'])),
}).passthrough();

export const userStatusSchema = z.object({ status: z.enum(['active', 'suspended']) }).strict();

export const settingsSchema = z.object({
  easypaisaNumber: z.string().trim().max(30).optional(),
  easypaisaTitle: z.string().trim().max(100).optional(),
  jazzcashNumber: z.string().trim().max(30).optional(),
  jazzcashTitle: z.string().trim().max(100).optional(),
  raastIban: z.string().trim().max(40).optional(),
  raastTitle: z.string().trim().max(100).optional(),
  adminWhatsapp: z.string().trim().max(20).regex(/^[0-9+]*$/, 'WhatsApp number may contain digits only.').optional(),
}).strict();
