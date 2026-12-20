import { ObjectId } from 'mongodb';
import Stripe from 'stripe';
import { db } from '../../config/db.ts';
import type { BatchDocument } from '../batches/batch.model.ts';
import type { OrderDocument } from '../orders/order.model.ts';
import type { PaymentDocument } from './payment.model.ts';

const payments = () => db.collection<PaymentDocument>('payments');
const orders = () => db.collection<OrderDocument>('orders');
const batches = () => db.collection<BatchDocument>('batches');

/** Business-rule failure the controller maps to its `status` code. */
export class PaymentServiceError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

// Lazily created so a missing key fails the request, not the whole server.
let stripeClient: Stripe | null = null;

const stripe = (): Stripe => {
  if (!stripeClient) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) throw new PaymentServiceError(500, 'STRIPE_SECRET_KEY is not configured');
    stripeClient = new Stripe(key);
  }
  return stripeClient;
};

/** Builds the `payments` row shared by the verify and cancel flows. */
const buildPaymentRecord = (
  order: OrderDocument,
  stripeSessionId: string,
  status: PaymentDocument['status'],
  operatorEmail: string,
): Omit<PaymentDocument, '_id'> => ({
  orderId: order._id as ObjectId,
  batchId: order.batchId,
  tranId: order.tranId,
  stripeSessionId,
  amount: order.totalAmount,
  currency: 'BDT',
  status,
  paymentMethod: 'stripe',
  buyerEmail: order.buyerEmail,
  operatorEmail,
  cropName: order.cropName,
  createdAt: new Date(),
});


export async function verifyPayment(sessionId: string, tranId: string): Promise<{
  order: OrderDocument;
  paymentStatus: OrderDocument['paymentStatus'];
}> {
  let session: Stripe.Checkout.Session;
  try {
    session = await stripe().checkout.sessions.retrieve(sessionId);
  } catch {
    throw new PaymentServiceError(400, 'Unable to verify checkout session');
  }

  if (session.payment_status !== 'paid') {
    throw new PaymentServiceError(400, 'Payment has not completed');
  }

  const order = await orders().findOne({ tranId });
  if (!order) {
    throw new PaymentServiceError(404, 'Order not found');
  }
  if (order.stripeSessionId !== session.id) {
    throw new PaymentServiceError(400, 'Checkout session does not match this order');
  }

  
  if (order.status !== 'pending') {
    return { order, paymentStatus: order.paymentStatus };
  }

  const batch = await batches().findOne({ _id: order.batchId });

  // Atomic: only decrements while the batch is still open with enough stock.
  const updatedBatch = await batches().findOneAndUpdate(
    { _id: order.batchId, status: 'open', availableKg: { $gte: order.quantityKg } },
    { $inc: { availableKg: -order.quantityKg } },
    { returnDocument: 'after' },
  );

  const payment = buildPaymentRecord(order, session.id, 'VALID', batch?.operatorEmail ?? '');
  await payments().insertOne(payment);

  const now = new Date();
  const nextStatus: OrderDocument['status'] = updatedBatch ? 'confirmed' : 'cancelled';
  const nextPaymentStatus: OrderDocument['paymentStatus'] = updatedBatch ? 'paid' : 'refund_pending';

  const updatedOrder = await orders().findOneAndUpdate(
    { _id: order._id },
    { $set: { status: nextStatus, paymentStatus: nextPaymentStatus, updatedAt: now } },
    { returnDocument: 'after' },
  );

  return { order: updatedOrder ?? { ...order, status: nextStatus, paymentStatus: nextPaymentStatus }, paymentStatus: nextPaymentStatus };
}


/** Marks an abandoned (still pending) checkout as failed. */
export async function cancelPayment(tranId: string): Promise<OrderDocument> {
  const order = await orders().findOne({ tranId });
  if (!order) {
    throw new PaymentServiceError(404, 'Order not found');
  }
  if (order.status !== 'pending') {
    throw new PaymentServiceError(400, 'Only pending orders can be cancelled');
  }

  const batch = await batches().findOne({ _id: order.batchId });
  const payment = buildPaymentRecord(order, order.stripeSessionId, 'CANCELLED', batch?.operatorEmail ?? '');
  await payments().insertOne(payment);

  const updated = await orders().findOneAndUpdate(
    { _id: order._id },
    { $set: { status: 'failed', updatedAt: new Date() } },
    { returnDocument: 'after' },
  );

  if (!updated) {
    throw new PaymentServiceError(404, 'Order not found');
  }
  return updated;
}


/** Buyer's payment history, newest first. */
export async function getMyPayments(email: string): Promise<PaymentDocument[]> {
  return payments().find({ buyerEmail: email }).sort({ createdAt: -1 }).toArray();
}


/** Every payment record on the platform (for admin). */
export async function getAllPayments(): Promise<PaymentDocument[]> {
  return payments().find({}).sort({ createdAt: -1 }).toArray();
}
