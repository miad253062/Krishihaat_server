import { ObjectId, type Filter } from 'mongodb';
import { db } from '../../config/db.ts';
import type { BatchDocument } from '../batches/batch.model.ts';
import type { FeedbackDocument, FeedbackInput, FeedbackQueryFilter } from './feedback.model.ts';

const feedbacks = () => db.collection<FeedbackDocument>('feedbacks');
const batches = () => db.collection<BatchDocument>('batches');

/** Business-rule failure the controller maps to its `status` code. */
export class FeedbackServiceError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/**
 * Saves a notice and copies the batch details onto it server-side, so the
 * title, crop and operator info always come from the real batch record.
 */
export async function createFeedback(payload: FeedbackInput): Promise<FeedbackDocument> {
  if (!ObjectId.isValid(payload.batchId)) {
    throw new FeedbackServiceError(400, 'Invalid batch id');
  }

  const batch = await batches().findOne({ _id: new ObjectId(payload.batchId) });
  if (!batch) {
    throw new FeedbackServiceError(404, 'Batch not found');
  }

  const doc: Omit<FeedbackDocument, '_id'> = {
    batchId: payload.batchId,
    batchTitle: batch.title,
    cropName: batch.cropName,
    operatorName: batch.operatorName,
    operatorEmail: batch.operatorEmail,
    farmName: batch.farmName,
    userId: payload.userId ?? null,
    userName: payload.userName,
    userEmail: payload.userEmail,
    type: payload.type,
    message: payload.message,
    createdAt: new Date(),
  };

  const result = await feedbacks().insertOne(doc);
  return { _id: result.insertedId, ...doc };
}

/** Notices matching the optional filters, strictly newest first. */
export async function getNotices(filter: FeedbackQueryFilter = {}): Promise<FeedbackDocument[]> {
  const query: Filter<FeedbackDocument> = {};
  if (filter.batchId) query.batchId = filter.batchId;
  if (filter.type) query.type = filter.type;

  let cursor = feedbacks().find(query).sort({ createdAt: -1 });
  if (filter.limit !== undefined) cursor = cursor.limit(filter.limit);

  return cursor.toArray();
}

/** Removes one notice; throws 400/404 when the id is invalid or unknown. */
export async function deleteNotice(id: string): Promise<void> {
  if (!ObjectId.isValid(id)) {
    throw new FeedbackServiceError(400, 'Invalid feedback id');
  }

  const result = await feedbacks().deleteOne({ _id: new ObjectId(id) });
  if (result.deletedCount === 0) {
    throw new FeedbackServiceError(404, 'Notice not found');
  }
}
