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

type UserStatsRow = {
  _id: null;
  totalUsers: number;
  totalBuyers: number;
  totalOperators: number;
  verifiedOperators: number;
  pendingOperators: number;
  blockedUsers: number;
};

type CountRow = {
  _id: null;
  total: number;
  activeOrOpen: number;
};

type GroupRow = {
  _id: string;
  count: number;
};

type RevenueRow = {
  _id: null;
  totalRevenue: number;
};

export async function getAdminStats(): Promise<AdminStats> {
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
        pendingOperators: {
          $sum: {
            $cond: [
              { $and: [{ $eq: ['$role', 'operator'] }, { $ne: ['$isVerified', true] }] },
              1,
              0,
            ],
          },
        },
        blockedUsers: { $sum: { $cond: [{ $eq: ['$isBlocked', true] }, 1, 0] } },
      },
    },
  ];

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

  const orderCountPipeline: Document[] = [{ $group: { _id: null, total: { $sum: 1 } } }];
  const ordersByStatusPipeline: Document[] = [
    { $group: { _id: '$status', count: { $sum: 1 } } },
    { $sort: { count: -1, _id: 1 } },
    { $project: { _id: 0, status: '$_id', count: 1 } },
  ];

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
    pendingOperators: userStats?.pendingOperators ?? 0,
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
