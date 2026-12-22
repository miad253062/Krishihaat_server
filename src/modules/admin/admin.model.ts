export type StatusCount = {
  status: string;
  count: number;
};

export type CategoryCount = {
  category: string;
  count: number;
};

export type AdminStats = {
  totalUsers: number;
  totalBuyers: number;
  totalOperators: number;
  verifiedOperators: number;
  pendingOperators: number;
  blockedUsers: number;
  totalCrops: number;
  activeCrops: number;
  totalBatches: number;
  openBatches: number;
  totalOrders: number;
  totalRevenue: number;
  ordersByStatus: StatusCount[];
  batchesByStatus: StatusCount[];
  cropsByCategory: CategoryCount[];
};
