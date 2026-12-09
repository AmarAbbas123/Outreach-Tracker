import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createBlacklistSchema } from '../schemas/blacklist.schema.js';
import {
  listBlacklist,
  addBlacklist,
  deleteBlacklist,
} from '../controllers/blacklist.controller.js';

const router = Router();

router.use(requireAuth);

router.get('/', listBlacklist);
router.post('/', validate(createBlacklistSchema), addBlacklist);
router.delete('/:id', deleteBlacklist);

export default router;
