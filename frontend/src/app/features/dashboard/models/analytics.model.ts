export interface AnalyticsSummary {
  totalRecords: KpiPoint;
  verified: KpiPoint;
  pending: KpiPoint;
  activeUsers: KpiPoint;
}

export interface KpiPoint {
  value: number;
  /** signed delta vs previous period, e.g. +12.4 means +12.4% */
  deltaPct: number;
  /** mini-series for sparkline (most-recent last) */
  series: number[];
}

export type KpiKey = keyof AnalyticsSummary;
