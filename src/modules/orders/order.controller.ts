import type { Request, Response } from 'express';
import { rejectIfBlocked } from '../users/block-guard.ts';
import * as orderService from './order.service.ts';
import { OrderServiceError } from './order.service.ts';
import type { OrderInitInput } from './order.model.ts';

const sendSuccess = <T>(res: Response, status: number, message: string, data: T): void => {
  res.status(status).json({ success: true, message, data });
};

const sendError = (res: Response, status: number, message: string): void => {
  res.status(status).json({ success: false, message, data: null });
};

/** Maps business-rule failures to their status code; everything else is a 500. */
const sendCaughtError = (res: Response, error: unknown, label: string): void => {
  if (error instanceof OrderServiceError) {
    sendError(res, error.status, error.message);
    return;
  }
  console.error(`${label} failed:`, error);
  sendError(res, 500, 'Internal server error');
};

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;

const isPositiveNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0;

export async function initOrderHandler(req: Request, res: Response): Promise<void> {
  try {
    const body = (req.body ?? {}) as Partial<OrderInitInput>;

    if (await rejectIfBlocked(req, res, { email: body.buyerEmail })) return;

    if (!isNonEmptyString(body.batchId)) return sendError(res, 400, 'batchId is required');
    if (!isPositiveNumber(body.quantityKg)) return sendError(res, 400, 'quantityKg must be a positive number');
    if (!isNonEmptyString(body.buyerName)) return sendError(res, 400, 'buyerName is required');
    if (!isNonEmptyString(body.buyerEmail)) return sendError(res, 400, 'buyerEmail is required');
    if (!isNonEmptyString(body.buyerPhone)) return sendError(res, 400, 'buyerPhone is required');
    if (!isNonEmptyString(body.deliveryDistrict)) return sendError(res, 400, 'deliveryDistrict is required');
    if (!isNonEmptyString(body.deliveryAddress)) return sendError(res, 400, 'deliveryAddress is required');

    const data = await orderService.initOrder({
      batchId: body.batchId.trim(),
      quantityKg: body.quantityKg,
      buyerName: body.buyerName.trim(),
      buyerEmail: body.buyerEmail.trim(),
      buyerPhone: body.buyerPhone.trim(),
      deliveryDistrict: body.deliveryDistrict.trim(),
      deliveryAddress: body.deliveryAddress.trim(),
    });

    sendSuccess(res, 201, 'Checkout session created', data);
  } catch (error) {
    sendCaughtError(res, error, 'initOrder');
  }
}

export async function getMyOrdersHandler(req: Request, res: Response): Promise<void> {
  try {
    const q = req.query as Record<string, unknown>;
    if (!isNonEmptyString(q.email)) return sendError(res, 400, 'email is required');

    const orders = await orderService.getMyOrders(q.email.trim());
    sendSuccess(res, 200, 'Orders fetched successfully', orders);
  } catch (error) {
    sendCaughtError(res, error, 'getMyOrders');
  }
}

export async function getOrdersByBatchHandler(req: Request, res: Response): Promise<void> {
  try {
    const { batchId } = req.params;
    if (typeof batchId !== 'string' || !isNonEmptyString(batchId)) {
      return sendError(res, 400, 'batchId is required');
    }

    const orders = await orderService.getOrdersByBatch(batchId);
    sendSuccess(res, 200, 'Orders fetched successfully', orders);
  } catch (error) {
    sendCaughtError(res, error, 'getOrdersByBatch');
  }
}

export async function getAllOrdersHandler(req: Request, res: Response): Promise<void> {
  try {
    const orders = await orderService.getAllOrders();
    sendSuccess(res, 200, 'Orders fetched successfully', orders);
  } catch (error) {
    sendCaughtError(res, error, 'getAllOrders');
  }
}

export async function updateOrderStatusHandler(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    if (typeof id !== 'string') {
      return sendError(res, 400, 'Invalid order id');
    }

    const body = (req.body ?? {}) as { status?: unknown };
    if (typeof body.status !== 'string' || !body.status.trim()) {
      return sendError(res, 400, 'status is required');
    }

    const updated = await orderService.updateOrderStatus(id, body.status.trim());
    sendSuccess(res, 200, 'Order status updated successfully', updated);
  } catch (error) {
    sendCaughtError(res, error, 'updateOrderStatus');
  }
}
