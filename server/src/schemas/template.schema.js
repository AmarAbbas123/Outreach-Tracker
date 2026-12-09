import { z } from 'zod';
import { TEMPLATE_CATEGORIES, TEMPLATE_STYLES } from '../models/EmailTemplate.js';

const slugRegex = /^[a-z0-9-]+$/;

const maxHtmlBytes = (val) => Buffer.byteLength(val || '', 'utf8') <= 300 * 1024;

export const createTemplateSchema = z
  .object({
    name: z.string().trim().min(1, 'Template name is required.').max(200),
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .regex(slugRegex, 'Slug may only contain lowercase letters, numbers, and hyphens.')
      .max(120)
      .optional()
      .or(z.literal('')),
    category: z.enum(TEMPLATE_CATEGORIES).optional(),
    campaignType: z.enum(TEMPLATE_CATEGORIES).optional(),
    style: z.enum(TEMPLATE_STYLES).optional().default('plain'),
    tags: z.array(z.string().trim()).optional().default([]),
    subject: z.string().trim().min(1, 'Subject line is required.').max(500),
    preheader: z.string().trim().max(300).optional().default(''),
    html: z
      .string()
      .refine(maxHtmlBytes, 'Template HTML cannot exceed 300 KB.')
      .optional()
      .default(''),
    text: z.string().max(100000).optional().default(''),
    body: z.string().max(100000).optional().default(''),
  })
  .refine((data) => Boolean((data.text || data.body || data.html || '').trim()), {
    message: 'Email text or HTML content is required.',
    path: ['text'],
  });

export const updateTemplateSchema = z.object({
  name: z.string().trim().min(1).max(200).optional(),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(slugRegex, 'Slug may only contain lowercase letters, numbers, and hyphens.')
    .max(120)
    .optional()
    .or(z.literal('')),
  category: z.enum(TEMPLATE_CATEGORIES).optional(),
  campaignType: z.enum(TEMPLATE_CATEGORIES).optional(),
  style: z.enum(TEMPLATE_STYLES).optional(),
  tags: z.array(z.string().trim()).optional(),
  subject: z.string().trim().min(1).max(500).optional(),
  preheader: z.string().trim().max(300).optional(),
  html: z
    .string()
    .refine(maxHtmlBytes, 'Template HTML cannot exceed 300 KB.')
    .optional(),
  text: z.string().max(100000).optional(),
  body: z.string().max(100000).optional(),
});

export const previewTemplateSchema = z.object({
  prospectId: z.string().optional().nullable(),
  customVars: z.record(z.string(), z.any()).optional(),
});
