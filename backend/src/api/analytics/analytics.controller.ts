import { asyncHandler } from '../../utils/asyncHandler';
import { ok } from '../../utils/response';
import { AnalyticsService } from './analytics.service';

export const AnalyticsController = {
  summary: asyncHandler(async (_req, res) => {
    const data = await AnalyticsService.summary();
    return ok(res, data);
  }),
};
