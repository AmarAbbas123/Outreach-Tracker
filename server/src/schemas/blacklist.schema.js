import { z } from 'zod';

export const createBlacklistSchema = z.object({
  domain: z
    .string()
    .trim()
    .min(1, 'Domain is required')
    .max(255, 'Domain is too long'),
  reason: z.string().trim().max(500).optional().default(''),
});
