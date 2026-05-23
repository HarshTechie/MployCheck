import { Router } from 'express';

import { requireAuth } from '../../middleware/auth.middleware';
import { AnalyticsController } from './analytics.controller';

const router = Router();

router.use(requireAuth);
router.get('/summary', AnalyticsController.summary);

export { router as analyticsRouter };
