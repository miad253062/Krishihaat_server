import type { ObjectId } from 'mongodb';

export type OrderStatus = 'pending' | 'confirmed' | 'dispatched' | 'delivered' | 'failed' | 'cancelled';

export type OrderPaymentStatus = 'unpaid' | 'paid' | 'refund_pending';

// Mirrors the `orders` collection in the `krishihaat` DB. `batchTitle` and
// `cropName` are denormalized from the batch when the order is created.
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

/**
 * Fields accepted by `POST /api/v1/order/init`. `batchId`, `quantityKg` and
 * the buyer details come from the client; `totalAmount` and `tranId` are
 * always generated on the server.
 */
export type OrderInitInput = {
  batchId: string;
  quantityKg: number;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  deliveryDistrict: string;
  deliveryAddress: string;
};
