import express from 'express';
import {
  getAllOrdersHandler,
  getMyOrdersHandler,
  getOrdersByBatchHandler,
  initOrderHandler,
  updateOrderStatusHandler,
} from './order.controller.ts';
import { verifyToken, verifyUser, verifyOperator } from '../../middlewares/auth.middleware.ts';

export const orderRouter = express.Router();

orderRouter.use(express.json());

orderRouter.post('/init', verifyToken, verifyUser, initOrderHandler);
orderRouter.get('/my', verifyToken, verifyUser, getMyOrdersHandler);
orderRouter.get('/batch/:batchId', verifyToken, verifyOperator, getOrdersByBatchHandler);
orderRouter.patch('/:id/status', verifyToken, verifyOperator, updateOrderStatusHandler);
orderRouter.get('/', verifyToken, verifyOperator, getAllOrdersHandler);
