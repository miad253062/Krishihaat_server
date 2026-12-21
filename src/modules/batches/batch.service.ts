import { ObjectId, type Filter } from 'mongodb';
import { db } from '../../config/db.ts';
import type { CropDocument } from '../crops/crop.model.ts';
import type { OrderDocument } from '../orders/order.model.ts';
import type { UserDocument } from '../users/user.model.ts';
import type {
  BatchDocument,
  BatchInput,
  BatchPage,
  BatchQueryFilter,
  BatchStatus,
  BatchUpdateInput,
} from './batch.model.ts';

const batches = () => db.collection<BatchDocument>('batches');
const crops = () => db.collection<CropDocument>('crops');
const orders = () => db.collection<OrderDocument>('orders');
const users = () => db.collection<UserDocument>('user');

/** Escapes user input so characters like `(` can't break the regex. */
const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Business-rule failure the controller maps to its `status` code. */
export class BatchServiceError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** Legal status changes — `delivered` and `cancelled` are final. */
const ALLOWED_TRANSITIONS: Record<BatchStatus, readonly BatchStatus[]> = {
  open: ['dispatched', 'cancelled'],
  dispatched: ['delivered'],
  delivered: [],
  cancelled: [],
};


export async function createBatch(payload: BatchInput): Promise<BatchDocument> {
  const operator = await users().findOne({ email: payload.operatorEmail });
  if (!operator) {
    throw new BatchServiceError(403, 'Operator account not found');
  }
  if (operator.isVerified !== true) {
    throw new BatchServiceError(403, 'Operator must be verified before posting batches');
  }

  if (!ObjectId.isValid(payload.cropId)) {
    throw new BatchServiceError(400, 'Invalid crop id');
  }
  const crop = await crops().findOne({ _id: new ObjectId(payload.cropId) });
  if (!crop) {
    throw new BatchServiceError(400, 'Crop not found');
  }
  if (crop.isActive !== true) {
    throw new BatchServiceError(400, 'Crop is inactive');
  }

  const now = new Date();
  const doc: Omit<BatchDocument, '_id'> = {
    cropId: crop._id,
    cropName: crop.name,
    category: crop.category,
    title: payload.title,
    description: payload.description,
    district: payload.district,
    harvestDate: new Date(payload.harvestDate),
    totalKg: payload.totalKg,
    availableKg: payload.totalKg,
    pricePerKg: payload.pricePerKg,
    minOrderKg: payload.minOrderKg,
    deliveryCharge: payload.deliveryCharge,
    status: 'open',
    operatorName: payload.operatorName,
    operatorEmail: payload.operatorEmail,
    farmName: payload.farmName,
    createdAt: now,
    updatedAt: now,
  };
  if (payload.image !== undefined) doc.image = payload.image;

  const result = await batches().insertOne(doc);
  return { ...doc, _id: result.insertedId };
}


export async function getAllBatches(filter: BatchQueryFilter = {}): Promise<BatchPage> {
  const query: Filter<BatchDocument> = {};

  if (filter.search) {
    const search = new RegExp(escapeRegex(filter.search), 'i');
    query.$or = [{ title: search }, { cropName: search }, { farmName: search }];
  }
  if (filter.category) query.category = filter.category;
  if (filter.district) query.district = filter.district;
  if (filter.status) query.status = filter.status;
  if (filter.operatorEmail) query.operatorEmail = filter.operatorEmail;

  const sort: Record<string, 1 | -1> =
    filter.sort === 'price-asc'
      ? { pricePerKg: 1 }
      : filter.sort === 'price-desc'
        ? { pricePerKg: -1 }
        : filter.sort === 'harvest-asc'
          ? { harvestDate: 1 }
          : { createdAt: -1 };

  const page = Math.max(filter.page ?? 1, 1);
  const limit = Math.max(filter.limit ?? 9, 1);

  const total = await batches().countDocuments(query);
  const docs = await batches()
    .find(query)
    .sort(sort)
    .skip((page - 1) * limit)
    .limit(limit)
    .toArray();

  return { batches: docs, total, page, totalPages: Math.ceil(total / limit) };
}


export async function getBatchById(id: string): Promise<BatchDocument | null> {
  if (!ObjectId.isValid(id)) return null;

  return batches().findOne({ _id: new ObjectId(id) });
}


export async function updateBatch(id: string, payload: BatchUpdateInput): Promise<BatchDocument | null> {
  if (!ObjectId.isValid(id)) return null;

  const existing = await batches().findOne({ _id: new ObjectId(id) });
  if (!existing) return null;
  if (existing.status !== 'open') {
    throw new BatchServiceError(400, 'Only open batches can be edited');
  }
  // Re-checked on every write, not just at creation: an operator whose
  // verification was revoked must not be able to edit existing batches.
  const operator = await users().findOne({ email: existing.operatorEmail });
  if (!operator) {
    throw new BatchServiceError(403, 'Operator account not found');
  }
  if (operator.isVerified !== true) {
    throw new BatchServiceError(403, 'Operator must be verified before editing batches');
  }

  const { totalKg, harvestDate, ...rest } = payload;
  const update: Partial<BatchDocument> = { ...rest, updatedAt: new Date() };
  if (harvestDate !== undefined) update.harvestDate = new Date(harvestDate);

  if (totalKg !== undefined) {
    const soldKg = existing.totalKg - existing.availableKg;
    if (totalKg < soldKg) {
      throw new BatchServiceError(400, `totalKg cannot be below the ${soldKg} kg already sold`);
    }
    update.totalKg = totalKg;
    update.availableKg = totalKg - soldKg;
  }

  return batches().findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: update },
    { returnDocument: 'after' },
  );
}


export async function updateBatchStatus(id: string, newStatus: BatchStatus): Promise<BatchDocument | null> {
  if (!ObjectId.isValid(id)) return null;

  const existing = await batches().findOne({ _id: new ObjectId(id) });
  if (!existing) return null;
  if (!ALLOWED_TRANSITIONS[existing.status].includes(newStatus)) {
    throw new BatchServiceError(400, `Cannot change status from "${existing.status}" to "${newStatus}"`);
  }

  // Cascade the batch step onto its buyer orders — same legal steps as
  // order.service.ts (confirmed → dispatched → delivered), plus the cancel
  // path which flags paid orders for refund.
  const now = new Date();
  if (existing.status === 'open' && newStatus === 'dispatched') {
    await orders().updateMany(
      { batchId: new ObjectId(id), status: 'confirmed' },
      { $set: { status: 'dispatched', updatedAt: now } },
    );
  } else if (existing.status === 'dispatched' && newStatus === 'delivered') {
    await orders().updateMany(
      { batchId: new ObjectId(id), status: 'dispatched' },
      { $set: { status: 'delivered', updatedAt: now } },
    );
  } else if (existing.status === 'open' && newStatus === 'cancelled') {
    await orders().updateMany(
      { batchId: new ObjectId(id), status: 'confirmed' },
      { $set: { status: 'cancelled', paymentStatus: 'refund_pending', updatedAt: now } },
    );
  }

  return batches().findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { status: newStatus, updatedAt: now } },
    { returnDocument: 'after' },
  );
}


export async function deleteBatch(id: string): Promise<boolean> {
  if (!ObjectId.isValid(id)) return false;

  const batchId = new ObjectId(id);

  // A batch with live buyer orders can never be removed out from under them.
  const confirmedOrders = await orders().countDocuments({
    batchId,
    status: { $in: ['confirmed', 'dispatched', 'delivered'] },
  });
  if (confirmedOrders > 0) {
    throw new BatchServiceError(400, 'Cannot delete a batch that already has confirmed orders.');
  }

  const result = await batches().deleteOne({ _id: batchId });
  return result.deletedCount === 1;
}
