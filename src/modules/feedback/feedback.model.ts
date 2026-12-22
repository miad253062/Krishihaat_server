import type { ObjectId } from 'mongodb';

export type FeedbackType = 'feedback' | 'complaint';

// Mirrors the `feedbacks` collection in the `krishihaat` DB. The batch fields
// are denormalized from the batch when the notice is created so they can never
// be spoofed by the client.
export type FeedbackDocument = {
  _id?: ObjectId;
  batchId: string;
  batchTitle: string;
  cropName: string;
  operatorName: string;
  operatorEmail: string;
  farmName: string;
  userId: string | null;
  userName: string;
  userEmail: string;
  type: FeedbackType;
  message: string;
  createdAt: Date;
};

/**
 * Fields accepted by `POST /api/v1/feedback`. `batchTitle`, `cropName`,
 * `operatorName`, `operatorEmail` and `farmName` are always filled in by the
 * service from the batch record.
 */
export type FeedbackInput = {
  batchId: string;
  type: FeedbackType;
  message: string;
  userId?: string | null;
  userName: string;
  userEmail: string;
};

/** Optional filters for `GET /api/v1/feedback`. */
export type FeedbackQueryFilter = {
  batchId?: string;
  type?: FeedbackType;
  limit?: number;
};
