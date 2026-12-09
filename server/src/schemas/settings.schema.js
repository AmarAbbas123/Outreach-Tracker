import { z } from 'zod';

export const renameTagSchema = z.object({
  oldTag: z.string().trim().min(1, 'Existing tag is required'),
  newTag: z.string().trim().min(1, 'New tag name is required').max(64, 'Tag is too long'),
});

export const deleteTagSchema = z.object({
  tag: z.string().trim().min(1, 'Tag name is required'),
});

export const deleteAccountSchema = z.object({
  password: z.string().min(1, 'Current password is required to confirm account deletion'),
});
