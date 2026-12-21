import { ObjectId } from 'mongodb';
import Stripe from 'stripe';
import { db } from '../../config/db.ts';
import type { BatchDocument } from '../batches/batch.model.ts';
import type { OrderDocument, OrderInitInput } from './order.model.ts';

const orders = () => db.collection<OrderDocument>('orders');
const batches = () => db.collection<BatchDocument>('batches');

/** Business-rule failure the controller maps to its `status` code. */
export class OrderServiceError extends Error {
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
    if (!key) throw new OrderServiceError(500, 'STRIPE_SECRET_KEY is not configured');
    stripeClient = new Stripe(key);
  }
  return stripeClient;
};

const clientUrl = () => process.env.CLIENT_URL ?? 'http://localhost:3000';

/** `KH_<timestamp>_<random>` — unique per order attempt. */
const makeTranId = (): string =>
  `KH_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;


export async function initOrder(payload: OrderInitInput): Promise<{
  gatewayUrl: string;
  tranId: string;
  orderId: string;
  sessionId: string;
}> {
  if (!ObjectId.isValid(payload.batchId)) {
    throw new OrderServiceError(400, 'Invalid batch id');
  }
  const batch = await batches().findOne({ _id: new ObjectId(payload.batchId) });
  if (!batch) {
    throw new OrderServiceError(404, 'Batch not found');
  }
  if (batch.status !== 'open') {
    throw new OrderServiceError(400, 'Batch is not open for pre-orders');
  }

  // The harvest day counts as passed once the day is over.
  const harvestDayEnd = new Date(batch.harvestDate);
  harvestDayEnd.setHours(23, 59, 59, 999);
  if (harvestDayEnd.getTime() < Date.now()) {
    throw new OrderServiceError(400, 'The harvest date for this batch has passed');
  }

  if (!Number.isInteger(payload.quantityKg)) {
    throw new OrderServiceError(400, 'quantityKg must be an integer');
  }
  if (payload.quantityKg < batch.minOrderKg) {
    throw new OrderServiceError(400, `Order must be at least ${batch.minOrderKg} kg`);
  }
  if (payload.quantityKg > batch.availableKg) {
    throw new OrderServiceError(400, `Only ${batch.availableKg} kg is still available`);
  }

  // Never trust a client-sent amount — price always comes from the batch.
  const totalAmount = payload.quantityKg * batch.pricePerKg + batch.deliveryCharge;
  const tranId = makeTranId();
  const now = new Date();

  const doc: Omit<OrderDocument, '_id'> = {
    tranId,
    batchId: batch._id,
    batchTitle: batch.title,
    cropName: batch.cropName,
    buyerName: payload.buyerName,
    buyerEmail: payload.buyerEmail,
    buyerPhone: payload.buyerPhone,
    deliveryDistrict: payload.deliveryDistrict,
    deliveryAddress: payload.deliveryAddress,
    quantityKg: payload.quantityKg,
    totalAmount,
    status: 'pending',
    paymentStatus: 'unpaid',
    stripeSessionId: '',
    createdAt: now,
    updatedAt: now,
  };

  const result = await orders().insertOne(doc);
  const orderId = result.insertedId;

  const session = await stripe().checkout.sessions.create({
    mode: 'payment',
    currency: 'bdt',
    customer_email: payload.buyerEmail,
    line_items: [
      {
        price_data: {
          currency: 'bdt',
          unit_amount: Math.round(totalAmount * 100),
          product_data: { name: batch.title },
        },
        quantity: 1,
      },
    ],
    success_url: `${clientUrl()}/payment/success?session_id={CHECKOUT_SESSION_ID}&tranId=${tranId}`,
    cancel_url: `${clientUrl()}/payment/cancel?tranId=${tranId}`,
  });

  await orders().updateOne(
    { _id: orderId },
    { $set: { stripeSessionId: session.id, updatedAt: new Date() } },
  );

  return {
    gatewayUrl: session.url ?? '',
    tranId,
    orderId: orderId.toString(),
    sessionId: session.id,
  };
}


/** Buyer's own orders, newest first. */
export async function getMyOrders(email: string): Promise<OrderDocument[]> {
  return orders().find({ buyerEmail: email }).sort({ createdAt: -1 }).toArray();
}


/** Orders placed against one batch (for its operator). */
export async function getOrdersByBatch(batchId: string): Promise<OrderDocument[]> {
  if (!ObjectId.isValid(batchId)) {
    throw new OrderServiceError(400, 'Invalid batch id');
  }
  return orders()
    .find({ batchId: new ObjectId(batchId) })
    .sort({ createdAt: -1 })
    .toArray();
}


/** Every order on the platform (for admin). */
export async function getAllOrders(): Promise<OrderDocument[]> {
  return orders().find({}).sort({ createdAt: -1 }).toArray();
}


/**
 * Legal operator-driven order steps: `confirmed` → `dispatched` → `delivered`.
 * `pending` must settle through payment first; `cancelled`/`failed` are final.
 */
const ALLOWED_TRANSITIONS: Partial<Record<OrderDocument['status'], OrderDocument['status']>> = {
  confirmed: 'dispatched',
  dispatched: 'delivered',
};


/** Moves an order one step along the fulfilment path and returns it. */
export async function updateOrderStatus(orderId: string, nextStatus: string): Promise<OrderDocument> {
  if (!ObjectId.isValid(orderId)) {
    throw new OrderServiceError(400, 'Invalid order id');
  }

  const order = await orders().findOne({ _id: new ObjectId(orderId) });
  if (!order) {
    throw new OrderServiceError(404, 'Order not found');
  }

  const allowedNext = ALLOWED_TRANSITIONS[order.status];
  if (allowedNext === undefined || allowedNext !== nextStatus) {
    throw new OrderServiceError(400, 'Invalid order status transition');
  }

  const updated = await orders().findOneAndUpdate(
    { _id: order._id },
    { $set: { status: nextStatus, updatedAt: new Date() } },
    { returnDocument: 'after' },
  );
  if (!updated) {
    throw new OrderServiceError(404, 'Order not found');
  }

  return updated;
}
