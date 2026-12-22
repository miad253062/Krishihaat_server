import express from 'express';
import {
  createBatchHandler,
  deleteBatchHandler,
  getAllBatchesHandler,
  getBatchByIdHandler,
  updateBatchHandler,
  updateBatchStatusHandler,
} from './batch.controller.ts';

export const batchRouter = express.Router();

batchRouter.use(express.json());

batchRouter.post('/', createBatchHandler);
batchRouter.get('/', getAllBatchesHandler);
batchRouter.get('/:id', getBatchByIdHandler);
batchRouter.patch('/:id', updateBatchHandler);
batchRouter.patch('/:id/status', updateBatchStatusHandler);
batchRouter.delete('/:id', deleteBatchHandler);
