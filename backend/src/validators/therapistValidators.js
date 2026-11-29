import { z } from 'zod';

export const listQuerySchema = z.object({
  search: z.string().trim().max(80).optional(),
  specialization: z.string().trim().max(60).optional(),
  language: z.string().trim().max(40).optional(),
  sessionType: z.enum(['online', 'clinic']).optional(),
  minFee: z.coerce.number().min(0).optional(),
  maxFee: z.coerce.number().min(0).optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
});

// strict(): any extra field such as verificationStatus or userId is rejected (no mass assignment).
export const profileUpdateSchema = z.object({
  professionalName: z.string().trim().min(2).max(120).optional(),
  bio: z.string().trim().max(1500).optional(),
  qualifications: z.array(z.object({
    title: z.string().trim().min(2).max(150),
    institution: z.string().trim().max(150).optional(),
    year: z.coerce.number().int().min(1950).max(new Date().getFullYear()).optional(),
  })).max(15).optional(),
  experienceYears: z.coerce.number().min(0).max(70).optional(),
  specializations: z.array(z.string().trim().min(1).max(60)).max(15).optional(),
  languages: z.array(z.string().trim().min(1).max(40)).max(10).optional(),
  onlineFee: z.coerce.number().min(0).max(1000000).optional(),
  clinicFee: z.coerce.number().min(0).max(1000000).optional(),
  clinicAddress: z.string().trim().max(300).optional(),
  profileImage: z.string().trim().max(300).refine((u) => /^https?:\/\/[^\s]+$/i.test(u) || /^\/images\/[\w./-]+$/.test(u), 'Enter a valid image link.').optional().or(z.literal('')),
}).strict();

export const availabilitySchema = z.object({
  startTime: z.coerce.date(),
  endTime: z.coerce.date(),
  sessionType: z.enum(['online', 'clinic', 'both']).default('both'),
  slotMinutes: z.coerce.number().int().min(15).max(240).optional(),
});

export const verificationSchema = z.object({
  status: z.enum(['pending', 'approved', 'rejected', 'suspended']),
  note: z.string().trim().max(300).optional(),
});
