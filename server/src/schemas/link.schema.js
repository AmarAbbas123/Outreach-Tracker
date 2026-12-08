import { z } from 'zod';

const LINK_RELS = ['dofollow', 'nofollow', 'sponsored', 'ugc'];
const LINK_STATUSES = ['pending', 'live', 'lost'];

export const createLinkSchema = z.object({
  campaign: z.string().trim().min(1, 'Campaign is required'),
  prospect: z.string().trim().optional().nullable(),
  sourceUrl: z
    .string()
    .trim()
    .min(1, 'Source URL is required')
    .url('Please enter a valid Source URL (include https://)'),
  targetUrl: z
    .string()
    .trim()
    .optional()
    .default('')
    .refine(
      (val) => !val || /^https?:\/\/.+/i.test(val),
      'Target URL must start with http:// or https://'
    ),
  anchorText: z.string().trim().optional().default(''),
  rel: z.enum(LINK_RELS).optional().default('dofollow'),
  cost: z.coerce.number().min(0, 'Cost cannot be negative').optional().default(0),
  liveDate: z.string().optional().nullable(),
  lostDate: z.string().optional().nullable(),
  status: z.enum(LINK_STATUSES).optional().default('live'),
  notes: z.string().trim().optional().default(''),
});

export const updateLinkSchema = z.object({
  campaign: z.string().trim().min(1).optional(),
  prospect: z.string().trim().optional().nullable(),
  sourceUrl: z
    .string()
    .trim()
    .min(1)
    .url('Please enter a valid Source URL')
    .optional(),
  targetUrl: z
    .string()
    .trim()
    .optional()
    .refine(
      (val) => val === undefined || !val || /^https?:\/\/.+/i.test(val),
      'Target URL must start with http:// or https://'
    ),
  anchorText: z.string().trim().optional(),
  rel: z.enum(LINK_RELS).optional(),
  cost: z.coerce.number().min(0).optional(),
  liveDate: z.string().optional().nullable(),
  lostDate: z.string().optional().nullable(),
  status: z.enum(LINK_STATUSES).optional(),
  notes: z.string().trim().optional(),
});
