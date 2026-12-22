import type { ObjectId } from 'mongodb';

export type FeedbackType = 'feedback' | 'complaint';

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

export type FeedbackInput = {
  batchId: string;
  type: FeedbackType;
  message: string;
  userId?: string | null;
  userName: string;
  userEmail: string;
};

export type FeedbackQueryFilter = {
  batchId?: string;
  type?: FeedbackType;
  limit?: number;
};
