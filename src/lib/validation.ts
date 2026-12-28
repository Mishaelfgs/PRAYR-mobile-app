import { z } from 'zod';

import { fromDay, toDay } from '@/utils/dates';

const email = z.string().trim().pipe(z.email('Enter a valid email address.'));
const newPassword = z.string().min(8, 'Use at least 8 characters.').max(72, 'Use 72 characters or fewer.');

export const loginSchema = z.object({ email, password: z.string().min(1, 'Enter your password.') });

const fullName = z.string().trim().min(1, 'Tell us what to call you.').max(80, 'Use 80 characters or fewer.');

const mustTick = (message: string) => z.boolean().refine((ticked) => ticked, message);

export const consentSchema = z.object({
  isAdult: mustTick('PRAYR is for people aged 18 and over. Please tick the first box if that is you.'),
  agrees: mustTick('PRAYR needs your agreement to store your prayers. Please tick the second box to continue.'),
});
export type ConsentForm = z.infer<typeof consentSchema>;

export const signupSchema = consentSchema.extend({
  fullName,
  email,
  password: newPassword,
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({ password: newPassword, confirmation: z.string() })
  .refine((value) => value.password === value.confirmation, {
    path: ['confirmation'],
    message: "These passwords don't match.",
  });

export const changePasswordSchema = resetPasswordSchema.safeExtend({ current: z.string().min(1, 'Enter your current password.') });

export const profileSchema = z.object({
  fullName,
  prayerTimes: z.array(z.enum(['early_morning', 'morning', 'afternoon', 'evening', 'night', 'multiple'])),
});

export const prayerRequestSchema = z.object({
  title: z.string().trim().min(1, 'Give your prayer a short title.').max(120, 'Use 120 characters or fewer.'),
  description: z.string().trim().max(2000, 'Use 2,000 characters or fewer.'),
  category: z.string().trim().min(1, 'Name the category.').max(40, 'Use 40 characters or fewer.'),
  priority: z.enum(['low', 'normal', 'high']),
  scripture: z.string().trim().max(80, 'Use 80 characters or fewer.'),
});
export type PrayerRequestForm = z.infer<typeof prayerRequestSchema>;

const pastDay = z
  .string()
  .trim()
  .refine((day) => fromDay(day) !== null, 'Enter a date like 2026-01-31.')
  // Days in this form sort as text.
  .refine((day) => day <= toDay(new Date()), 'Choose today or an earlier day.');

export const journalSchema = z.object({
  title: z.string().trim().min(1, 'Give this entry a title.').max(120, 'Use 120 characters or fewer.'),
  content: z.string().trim().max(20000, 'Use 20,000 characters or fewer.'),
  day: pastDay,
  mood: z.string(),
  requestId: z.string(),
});
export type JournalForm = z.infer<typeof journalSchema>;

export const testimonySchema = z.object({
  title: z.string().trim().max(120, 'Use 120 characters or fewer.'),
  testimony: z.string().trim().max(5000, 'Use 5,000 characters or fewer.'),
  answeredOn: pastDay,
});
export type TestimonyForm = z.infer<typeof testimonySchema>;
