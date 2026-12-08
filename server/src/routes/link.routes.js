import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createLinkSchema, updateLinkSchema } from '../schemas/link.schema.js';
import {
  listLinks,
  createLink,
  updateLink,
  deleteLink,
  exportLinksCsv,
} from '../controllers/link.controller.js';

const router = Router();

router.use(requireAuth);

router.get('/export', exportLinksCsv);
router.get('/', listLinks);
router.post('/', validate(createLinkSchema), createLink);
router.patch('/:id', validate(updateLinkSchema), updateLink);
router.put('/:id', validate(updateLinkSchema), updateLink);
router.delete('/:id', deleteLink);

export default router;
