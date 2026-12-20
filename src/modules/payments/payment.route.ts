import express from 'express';
import {
  cancelPaymentHandler,
  getAllPaymentsHandler,
  getMyPaymentsHandler,
  verifyPaymentHandler,
} from './payment.controller.ts';

export const paymentRouter = express.Router();

// Body parsing scoped to payment routes so app.ts only needs the mount line.
paymentRouter.use(express.json());

paymentRouter.get('/verify', verifyPaymentHandler);
paymentRouter.post('/cancel', cancelPaymentHandler);
paymentRouter.get('/my', getMyPaymentsHandler);
paymentRouter.get('/', getAllPaymentsHandler);
