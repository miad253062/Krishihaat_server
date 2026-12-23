import express from 'express';
import { verifyAdmin, verifyOperator, verifyToken, verifyUser } from '../../middlewares/auth.middleware.ts';
import {
  getAllOrdersHandler,
  getMyOrdersHandler,
  getOrdersByBatchHandler,
  initOrderHandler,
  updateOrderStatusHandler,
} from './order.controller.ts';

export const orderRouter = express.Router();

orderRouter.use(express.json());

orderRouter.post('/init', verifyToken, verifyUser, initOrderHandler);
orderRouter.get('/my', verifyToken, verifyUser, getMyOrdersHandler);
orderRouter.get('/batch/:batchId', verifyToken, verifyOperator, getOrdersByBatchHandler);
orderRouter.patch('/:id/status', verifyToken, verifyOperator, updateOrderStatusHandler);
orderRouter.get('/', verifyToken, verifyAdmin, getAllOrdersHandler);
