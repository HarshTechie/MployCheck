import { Record as RecordModel } from '../../models/record.model';
import { User } from '../../models/user.model';

interface KpiPoint {
  value: number;
  deltaPct: number;
  series: number[];
}

export interface AnalyticsSummary {
  totalRecords: KpiPoint;
  verified: KpiPoint;
  pending: KpiPoint;
  activeUsers: KpiPoint;
}

const DAYS = 7;

export class AnalyticsService {
  static async summary(): Promise<AnalyticsSummary> {
    const now = new Date();
    const startOfWindow = new Date(now);
    startOfWindow.setUTCHours(0, 0, 0, 0);
    startOfWindow.setUTCDate(startOfWindow.getUTCDate() - (DAYS - 1));
    const previousWindowStart = new Date(startOfWindow);
    previousWindowStart.setUTCDate(previousWindowStart.getUTCDate() - DAYS);

    const [
      totalRecords,
      verified,
      pending,
      activeUsers,
      totalRecordsPrev,
      verifiedPrev,
      pendingPrev,
      activeUsersPrev,
      recordSeries,
      verifiedSeries,
      pendingSeries,
      userSeries,
    ] = await Promise.all([
      RecordModel.countDocuments({}),
      RecordModel.countDocuments({ status: 'VERIFIED' }),
      RecordModel.countDocuments({ status: 'PENDING' }),
      User.countDocuments({ status: 'ACTIVE', isDeleted: false }),

      RecordModel.countDocuments({ createdAt: { $lt: startOfWindow } }),
      RecordModel.countDocuments({ status: 'VERIFIED', verifiedAt: { $lt: startOfWindow } }),
      RecordModel.countDocuments({ status: 'PENDING', createdAt: { $lt: startOfWindow } }),
      User.countDocuments({ status: 'ACTIVE', isDeleted: false, createdAt: { $lt: startOfWindow } }),

      this.dailySeries(RecordModel, 'createdAt', startOfWindow, now),
      this.dailySeries(RecordModel, 'verifiedAt', startOfWindow, now, { status: 'VERIFIED' }),
      this.dailySeries(RecordModel, 'createdAt', startOfWindow, now, { status: 'PENDING' }),
      this.dailySeries(User, 'createdAt', startOfWindow, now, { isDeleted: false, status: 'ACTIVE' }),
    ]);

    return {
      totalRecords: kpi(totalRecords, totalRecordsPrev, recordSeries),
      verified: kpi(verified, verifiedPrev, verifiedSeries),
      pending: kpi(pending, pendingPrev, pendingSeries),
      activeUsers: kpi(activeUsers, activeUsersPrev, userSeries),
    };
  }

  private static async dailySeries(
    Model: typeof RecordModel | typeof User,
    field: string,
    from: Date,
    to: Date,
    extraMatch: Record<string, unknown> = {},
  ): Promise<number[]> {
    const rows = await Model.aggregate<{ _id: string; count: number }>([
      { $match: { ...extraMatch, [field]: { $gte: from, $lte: to } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: `$${field}` } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Densify — fill missing days with 0 so sparklines have stable width.
    const buckets = new Map(rows.map((r) => [r._id, r.count]));
    const out: number[] = [];
    const cursor = new Date(from);
    while (cursor <= to) {
      const key = cursor.toISOString().slice(0, 10);
      out.push(buckets.get(key) ?? 0);
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    return out;
  }
}

function kpi(value: number, previous: number, series: number[]): KpiPoint {
  const delta = previous === 0 ? (value > 0 ? 100 : 0) : ((value - previous) / previous) * 100;
  return { value, deltaPct: Math.round(delta * 10) / 10, series };
}
