import type { ObjectId } from 'mongodb';

export type OrderStatus = 'pending' | 'confirmed' | 'dispatched' | 'delivered' | 'failed' | 'cancelled';

export type OrderPaymentStatus = 'unpaid' | 'paid' | 'refund_pending';

export type OrderDocument = {
  _id?: ObjectId;
  tranId: string;
  batchId: ObjectId;
  batchTitle: string;
  cropName: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  deliveryDistrict: string;
  deliveryAddress: string;
  quantityKg: number;
  totalAmount: number;
  status: OrderStatus;
  paymentStatus: OrderPaymentStatus;
  stripeSessionId: string;
  createdAt: Date;
  updatedAt: Date;
};

export type OrderInitInput = {
  batchId: string;
  quantityKg: number;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  deliveryDistrict: string;
  deliveryAddress: string;
};
