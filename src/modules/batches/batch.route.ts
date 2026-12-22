import express from 'express';
import {
  createBatchHandler,
  deleteBatchHandler,
  getAllBatchesHandler,
  getBatchByIdHandler,
  updateBatchHandler,
  updateBatchStatusHandler,
} from './batch.controller.ts';
import { verifyToken, verifyOperator } from '../../middlewares/auth.middleware.ts';

export const batchRouter = express.Router();

batchRouter.use(express.json());

batchRouter.post('/', verifyToken, verifyOperator, createBatchHandler);
batchRouter.get('/', getAllBatchesHandler);
batchRouter.get('/:id', getBatchByIdHandler);
batchRouter.patch('/:id', verifyToken, verifyOperator, updateBatchHandler);
batchRouter.patch('/:id/status', verifyToken, verifyOperator, updateBatchStatusHandler);
batchRouter.delete('/:id', verifyToken, verifyOperator, deleteBatchHandler);
