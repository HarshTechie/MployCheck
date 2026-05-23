import { Router } from 'express';

import { requireAuth } from '../../middleware/auth.middleware';
import { ActivityController } from './activity.controller';

const router = Router();

router.use(requireAuth);
router.get('/', ActivityController.list);

export { router as activityRouter };
