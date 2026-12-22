import express from 'express';
import {
  getAllOrdersHandler,
  getMyOrdersHandler,
  getOrdersByBatchHandler,
  initOrderHandler,
  updateOrderStatusHandler,
} from './order.controller.ts';

export const orderRouter = express.Router();

orderRouter.use(express.json());

orderRouter.post('/init', initOrderHandler);
orderRouter.get('/my', getMyOrdersHandler);
orderRouter.get('/batch/:batchId', getOrdersByBatchHandler);
orderRouter.patch('/:id/status', updateOrderStatusHandler);
orderRouter.get('/', getAllOrdersHandler);
