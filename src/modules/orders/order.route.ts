import express from 'express';
import {
  getAllOrdersHandler,
  getMyOrdersHandler,
  getOrdersByBatchHandler,
  initOrderHandler,
  updateOrderStatusHandler,
} from './order.controller.ts';

export const orderRouter = express.Router();

// Body parsing scoped to order routes so app.ts only needs the mount line.
orderRouter.use(express.json());

orderRouter.post('/init', initOrderHandler);
orderRouter.get('/my', getMyOrdersHandler);
orderRouter.get('/batch/:batchId', getOrdersByBatchHandler);
orderRouter.patch('/:id/status', updateOrderStatusHandler);
orderRouter.get('/', getAllOrdersHandler);
