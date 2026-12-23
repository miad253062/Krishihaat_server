import express from 'express';
import { verifyAdmin, verifyToken, verifyUser } from '../../middlewares/auth.middleware.ts';
import {
  cancelPaymentHandler,
  getAllPaymentsHandler,
  getMyPaymentsHandler,
  verifyPaymentHandler,
} from './payment.controller.ts';

export const paymentRouter = express.Router();

paymentRouter.use(express.json());

// Stripe redirects the buyer here, so these two stay public.
paymentRouter.get('/verify', verifyPaymentHandler);
paymentRouter.post('/cancel', cancelPaymentHandler);
paymentRouter.get('/my', verifyToken, verifyUser, getMyPaymentsHandler);
paymentRouter.get('/', verifyToken, verifyAdmin, getAllPaymentsHandler);
