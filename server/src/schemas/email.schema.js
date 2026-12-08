import { z } from 'zod';

export const markEmailSentSchema = z.object({
  templateId: z.string().trim().optional().nullable(),
  subject: z.string().trim().min(1, 'Subject is required'),
  body: z.string().trim().min(1, 'Email body is required'),
  followUpDays: z.coerce.number().int().min(0).max(90).optional(),
  idempotencyKey: z.string().trim().max(128).optional().nullable(),
});

export const logEmailReplySchema = z.object({
  subject: z.string().trim().optional().default(''),
  body: z.string().trim().min(1, 'Reply text is required'),
  templateId: z.string().trim().optional().nullable(),
  nextStatus: z
    .enum(['replied', 'negotiating', 'agreed', 'lost'])
    .optional()
    .default('replied'),
  idempotencyKey: z.string().trim().max(128).optional().nullable(),
});
