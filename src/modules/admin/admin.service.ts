import type { Document } from 'mongodb';
import { db } from '../../config/db.ts';
import type { BatchDocument } from '../batches/batch.model.ts';
import type { CropDocument } from '../crops/crop.model.ts';
import type { OrderDocument } from '../orders/order.model.ts';
import type { PaymentDocument } from '../payments/payment.model.ts';
import type { UserDocument } from '../users/user.model.ts';
import type { AdminStats, CategoryCount, StatusCount } from './admin.model.ts';

const users = () => db.collection<UserDocument>('user');
const crops = () => db.collection<CropDocument>('crops');
const batches = () => db.collection<BatchDocument>('batches');
const orders = () => db.collection<OrderDocument>('orders');
const payments = () => db.collection<PaymentDocument>('payments');

/** Row shape produced by the user `$group` below. */
type UserStatsRow = {
  _id: null;
  totalUsers: number;
  totalBuyers: number;
  totalOperators: number;
  verifiedOperators: number;
  blockedUsers: number;
};

/** Row shape produced by the crops / batches / orders count `$group`s. */
type CountRow = {
  _id: null;
  total: number;
  activeOrOpen: number;
};

/** Row shape produced by the "group by key + count" `$group`s. */
type GroupRow = {
  _id: string;
  count: number;
};

/** Row shape produced by the payments revenue `$group` below. */
type RevenueRow = {
  _id: null;
  totalRevenue: number;
};

/**
 * Aggregates every Admin Overview number in one round of parallel queries.
 *
 * Everything is computed by native MongoDB aggregation pipelines
 * (`$match` → `$group` → `$sum` / `$cond` → `$sort` → `$project`); the driver
 * never pulls raw documents into Node. Empty collections yield zeros (and
 * empty chart arrays) instead of missing fields.
 */
export async function getAdminStats(): Promise<AdminStats> {
  // One pass over `user` for all five user counts ($cond acts as a
  // conditional SUM, i.e. COUNT IF). `isBlocked`/`isVerified` may be absent
  // on older documents, so compare against `true` (missing → false).
  const userPipeline: Document[] = [
    {
      $group: {
        _id: null,
        totalUsers: { $sum: 1 },
        totalBuyers: { $sum: { $cond: [{ $eq: ['$role', 'user'] }, 1, 0] } },
        totalOperators: { $sum: { $cond: [{ $eq: ['$role', 'operator'] }, 1, 0] } },
        verifiedOperators: {
          $sum: {
            $cond: [
              { $and: [{ $eq: ['$role', 'operator'] }, { $eq: ['$isVerified', true] }] },
              1,
              0,
            ],
          },
        },
        blockedUsers: { $sum: { $cond: [{ $eq: ['$isBlocked', true] }, 1, 0] } },
      },
    },
  ];

  // Crops: total + active in one pass, then a separate chart grouping.
  const cropCountPipeline: Document[] = [
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        activeOrOpen: { $sum: { $cond: [{ $eq: ['$isActive', true] }, 1, 0] } },
      },
    },
  ];
  const cropsByCategoryPipeline: Document[] = [
    { $group: { _id: '$category', count: { $sum: 1 } } },
    { $sort: { count: -1, _id: 1 } },
    { $project: { _id: 0, category: '$_id', count: 1 } },
  ];

  // Batches: total + open in one pass, then a chart grouping by status.
  const batchCountPipeline: Document[] = [
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        activeOrOpen: { $sum: { $cond: [{ $eq: ['$status', 'open'] }, 1, 0] } },
      },
    },
  ];
  const batchesByStatusPipeline: Document[] = [
    { $group: { _id: '$status', count: { $sum: 1 } } },
    { $sort: { count: -1, _id: 1 } },
    { $project: { _id: 0, status: '$_id', count: 1 } },
  ];

  // Orders: total in one pass, then a chart grouping by status.
  const orderCountPipeline: Document[] = [{ $group: { _id: null, total: { $sum: 1 } } }];
  const ordersByStatusPipeline: Document[] = [
    { $group: { _id: '$status', count: { $sum: 1 } } },
    { $sort: { count: -1, _id: 1 } },
    { $project: { _id: 0, status: '$_id', count: 1 } },
  ];

  // Only settled Stripe payments count as revenue (same rule as the
  // operator stats endpoint).
  const revenuePipeline: Document[] = [
    { $match: { status: 'VALID' } },
    { $group: { _id: null, totalRevenue: { $sum: '$amount' } } },
  ];

  const [
    userRows,
    cropCountRows,
    cropCategoryRows,
    batchCountRows,
    batchStatusRows,
    orderCountRows,
    orderStatusRows,
    revenueRows,
  ] = await Promise.all([
    users().aggregate<UserStatsRow>(userPipeline).toArray(),
    crops().aggregate<CountRow>(cropCountPipeline).toArray(),
    crops().aggregate<CategoryCount>(cropsByCategoryPipeline).toArray(),
    batches().aggregate<CountRow>(batchCountPipeline).toArray(),
    batches().aggregate<StatusCount>(batchesByStatusPipeline).toArray(),
    orders().aggregate<CountRow>(orderCountPipeline).toArray(),
    orders().aggregate<StatusCount>(ordersByStatusPipeline).toArray(),
    payments().aggregate<RevenueRow>(revenuePipeline).toArray(),
  ]);

  const userStats = userRows[0];
  const cropStats = cropCountRows[0];
  const batchStats = batchCountRows[0];
  const orderStats = orderCountRows[0];
  const revenueStats = revenueRows[0];

  return {
    totalUsers: userStats?.totalUsers ?? 0,
    totalBuyers: userStats?.totalBuyers ?? 0,
    totalOperators: userStats?.totalOperators ?? 0,
    verifiedOperators: userStats?.verifiedOperators ?? 0,
    blockedUsers: userStats?.blockedUsers ?? 0,
    totalCrops: cropStats?.total ?? 0,
    activeCrops: cropStats?.activeOrOpen ?? 0,
    totalBatches: batchStats?.total ?? 0,
    openBatches: batchStats?.activeOrOpen ?? 0,
    totalOrders: orderStats?.total ?? 0,
    totalRevenue: revenueStats?.totalRevenue ?? 0,
    ordersByStatus: orderStatusRows,
    batchesByStatus: batchStatusRows,
    cropsByCategory: cropCategoryRows,
  };
}
