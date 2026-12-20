import type { ObjectId } from 'mongodb';

export type PaymentRecordStatus = 'VALID' | 'CANCELLED';

export type PaymentDocument = {
  _id?: ObjectId;
  orderId: ObjectId;
  batchId: ObjectId;
  tranId: string;
  stripeSessionId: string;
  amount: number;
  currency: 'BDT';
  status: PaymentRecordStatus;
  paymentMethod: 'stripe';
  buyerEmail: string;
  operatorEmail: string;
  cropName: string;
  createdAt: Date;
};
