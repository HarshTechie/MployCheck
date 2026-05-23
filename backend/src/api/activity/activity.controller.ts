import { z } from 'zod';

import { Activity } from '../../models/activity.model';
import { User } from '../../models/user.model';
import { asyncHandler } from '../../utils/asyncHandler';
import { ok } from '../../utils/response';

const queryShape = z.object({
  limit: z.coerce.number().int().positive().max(100).default(20),
  since: z.string().datetime().optional(),
});

export const ActivityController = {
  list: asyncHandler(async (req, res) => {
    const { limit, since } = queryShape.parse(req.query);

    const filter: Record<string, unknown> = {};
    if (since) filter.createdAt = { $gt: new Date(since) };

    const docs = (await Activity.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate({ path: 'actorId', model: User, select: 'fullName avatarUrl' })
      .lean()) as unknown as Array<{
      _id: { toString: () => string };
      kind: string;
      category: string;
      severity: string;
      actorId: { _id: { toString: () => string }; fullName: string; avatarUrl?: string };
      targetType?: 'record' | 'user';
      targetId?: { toString: () => string };
      targetLabel?: string;
      message: string;
      createdAt: Date;
    }>;

    const payload = docs.map((d) => {
      const actor = d.actorId;
      return {
        id: d._id.toString(),
        kind: d.kind,
        category: d.category,
        severity: d.severity,
        actor: {
          id: actor._id.toString(),
          name: actor.fullName ?? 'Unknown',
          avatarUrl: actor.avatarUrl,
        },
        target: d.targetId && d.targetType
          ? { type: d.targetType, id: d.targetId.toString(), label: d.targetLabel ?? '' }
          : undefined,
        message: d.message,
        createdAt: d.createdAt.toISOString(),
      };
    });

    return ok(res, payload);
  }),
};
