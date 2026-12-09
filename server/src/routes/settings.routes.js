import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  renameTagSchema,
  deleteTagSchema,
  deleteAccountSchema,
} from '../schemas/settings.schema.js';
import {
  listTags,
  renameTag,
  deleteTag,
  exportWorkspaceData,
  deleteAccount,
} from '../controllers/settings.controller.js';

const router = Router();

router.use(requireAuth);

router.get('/tags', listTags);
router.patch('/tags/rename', validate(renameTagSchema), renameTag);
router.post('/tags/delete', validate(deleteTagSchema), deleteTag);
router.delete('/tags', deleteTag);
router.delete('/tags/:tag', deleteTag);

router.get('/export', exportWorkspaceData);
router.delete('/account', validate(deleteAccountSchema), deleteAccount);

export default router;
