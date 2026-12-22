import express from 'express';
import {
  cancelPaymentHandler,
  getAllPaymentsHandler,
  getMyPaymentsHandler,
  verifyPaymentHandler,
} from './payment.controller.ts';
import { verifyToken, verifyUser, verifyAdmin } from '../../middlewares/auth.middleware.ts';

export const paymentRouter = express.Router();

paymentRouter.use(express.json());

// Public as per instructions
paymentRouter.get('/verify', verifyPaymentHandler);
paymentRouter.post('/cancel', cancelPaymentHandler);
paymentRouter.get('/my', verifyToken, verifyUser, getMyPaymentsHandler);
paymentRouter.get('/', verifyToken, verifyAdmin, getAllPaymentsHandler);
