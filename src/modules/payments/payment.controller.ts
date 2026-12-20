import type { Request, Response } from 'express';
import * as paymentService from './payment.service.ts';
import { PaymentServiceError } from './payment.service.ts';

const sendSuccess = <T>(res: Response, status: number, message: string, data: T): void => {
  res.status(status).json({ success: true, message, data });
};

const sendError = (res: Response, status: number, message: string): void => {
  res.status(status).json({ success: false, message, data: null });
};

/** Maps business-rule failures to their status code; everything else is a 500. */
const sendCaughtError = (res: Response, error: unknown, label: string): void => {
  if (error instanceof PaymentServiceError) {
    sendError(res, error.status, error.message);
    return;
  }
  console.error(`${label} failed:`, error);
  sendError(res, 500, 'Internal server error');
};

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;

export async function verifyPaymentHandler(req: Request, res: Response): Promise<void> {
  try {
    const q = req.query as Record<string, unknown>;
    if (!isNonEmptyString(q.session_id)) return sendError(res, 400, 'session_id is required');
    if (!isNonEmptyString(q.tranId)) return sendError(res, 400, 'tranId is required');

    const data = await paymentService.verifyPayment(
      q.session_id.trim(),
      q.tranId.trim(),
    );

    sendSuccess(res, 200, 'Payment verified successfully', data);
  } catch (error) {
    sendCaughtError(res, error, 'verifyPayment');
  }
}

export async function cancelPaymentHandler(req: Request, res: Response): Promise<void> {
  try {
    const body = (req.body ?? {}) as { tranId?: unknown };
    if (!isNonEmptyString(body.tranId)) return sendError(res, 400, 'tranId is required');

    const order = await paymentService.cancelPayment(body.tranId.trim());
    sendSuccess(res, 200, 'Order marked as failed', order);
  } catch (error) {
    sendCaughtError(res, error, 'cancelPayment');
  }
}

export async function getMyPaymentsHandler(req: Request, res: Response): Promise<void> {
  try {
    const q = req.query as Record<string, unknown>;
    if (!isNonEmptyString(q.email)) return sendError(res, 400, 'email is required');

    const payments = await paymentService.getMyPayments(q.email.trim());
    sendSuccess(res, 200, 'Payments fetched successfully', payments);
  } catch (error) {
    sendCaughtError(res, error, 'getMyPayments');
  }
}

export async function getAllPaymentsHandler(req: Request, res: Response): Promise<void> {
  try {
    const payments = await paymentService.getAllPayments();
    sendSuccess(res, 200, 'Payments fetched successfully', payments);
  } catch (error) {
    sendCaughtError(res, error, 'getAllPayments');
  }
}
