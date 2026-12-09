import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createTemplateSchema,
  updateTemplateSchema,
  previewTemplateSchema,
} from '../schemas/template.schema.js';
import {
  listTemplates,
  listGalleryTemplates,
  getGalleryTemplate,
  useGalleryTemplate,
  createTemplate,
  getTemplate,
  updateTemplate,
  deleteTemplate,
  duplicateTemplate,
  previewTemplate,
} from '../controllers/template.controller.js';
import { downloadTemplateHtml } from '../controllers/templateDownload.js';

const router = Router();

router.use(requireAuth);

// Predefined gallery routes (must be declared BEFORE /:id)
router.get('/gallery', listGalleryTemplates);
router.get('/gallery/:slug', getGalleryTemplate);
router.post('/gallery/:slug/use', useGalleryTemplate);

// User templates & shared actions
router.get('/', listTemplates);
router.post('/', validate(createTemplateSchema), createTemplate);
router.get('/:id/download', downloadTemplateHtml);
router.get('/:id', getTemplate);
router.put('/:id', validate(updateTemplateSchema), updateTemplate);
router.delete('/:id', deleteTemplate);
router.post('/:id/duplicate', duplicateTemplate);
router.post('/:id/preview', validate(previewTemplateSchema), previewTemplate);

export default router;
