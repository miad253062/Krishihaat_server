/** Aggregated dashboard numbers for one operator (`GET /api/v1/operator/stats`). */
export type OperatorStats = {
  totalBatches: number;
  openBatches: number;
  totalKgSold: number;
  totalRevenue: number;
};
