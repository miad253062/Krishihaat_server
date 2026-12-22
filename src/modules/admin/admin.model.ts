/** One bucket of the `ordersByStatus` / `batchesByStatus` chart arrays. */
export type StatusCount = {
  status: string;
  count: number;
};

/** One bucket of the `cropsByCategory` chart array. */
export type CategoryCount = {
  category: string;
  count: number;
};

/** Aggregated dashboard numbers for the Admin Overview (`GET /api/v1/admin/stats`). */
export type AdminStats = {
  // Top summary counts
  totalUsers: number;
  totalBuyers: number;
  totalOperators: number;
  verifiedOperators: number;
  blockedUsers: number;
  totalCrops: number;
  activeCrops: number;
  totalBatches: number;
  openBatches: number;
  totalOrders: number;
  totalRevenue: number;
  // Chart aggregations
  ordersByStatus: StatusCount[];
  batchesByStatus: StatusCount[];
  cropsByCategory: CategoryCount[];
};
