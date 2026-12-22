import type { Document } from 'mongodb';
import { db } from '../../config/db.ts';
import type { BatchDocument } from '../batches/batch.model.ts';
import type { PaymentDocument } from '../payments/payment.model.ts';
import type { OperatorStats } from './operator.model.ts';

const batches = () => db.collection<BatchDocument>('batches');
const payments = () => db.collection<PaymentDocument>('payments');

type BatchStatsRow = {
  _id: null;
  totalBatches: number;
  openBatches: number;
  totalKgSold: number;
};

type RevenueStatsRow = {
  _id: null;
  totalRevenue: number;
};

export async function getOperatorStats(operatorEmail: string): Promise<OperatorStats> {
  const batchPipeline: Document[] = [
    { $match: { operatorEmail } },
    {
      $group: {
        _id: null,
        totalBatches: { $sum: 1 },
        openBatches: { $sum: { $cond: [{ $eq: ['$status', 'open'] }, 1, 0] } },
        totalKgSold: { $sum: { $subtract: ['$totalKg', '$availableKg'] } },
      },
    },
  ];

  const revenuePipeline: Document[] = [
    { $match: { operatorEmail, status: 'VALID' } },
    { $group: { _id: null, totalRevenue: { $sum: '$amount' } } },
  ];

  const [batchRows, revenueRows] = await Promise.all([
    batches().aggregate<BatchStatsRow>(batchPipeline).toArray(),
    payments().aggregate<RevenueStatsRow>(revenuePipeline).toArray(),
  ]);

  const batchStats = batchRows[0];
  const revenueStats = revenueRows[0];

  return {
    totalBatches: batchStats?.totalBatches ?? 0,
    openBatches: batchStats?.openBatches ?? 0,
    totalKgSold: batchStats?.totalKgSold ?? 0,
    totalRevenue: revenueStats?.totalRevenue ?? 0,
  };
}
