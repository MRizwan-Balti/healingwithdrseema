import { z } from 'zod';

const password = z
  .string()
  .min(8, 'Password must be at least 8 characters.')
  .max(72, 'Password is too long.')
  .regex(/[A-Za-z]/, 'Password must include a letter.')
  .regex(/\d/, 'Password must include a number.');

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name.').max(100),
  email: z.string().trim().toLowerCase().email('Please enter a valid email.'),
  phone: z.string().trim().max(30).optional(),
  password,
  accountType: z.string().optional().default('patient'),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email.'),
  password: z.string().min(1, 'Please enter your password.').max(72),
});

export const forgotSchema = z.object({ email: z.string().trim().toLowerCase().email('Please enter a valid email.') });

export const resetSchema = z.object({ token: z.string().min(10).max(200), password });

export const profileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().max(30).optional(),
}).strict();
