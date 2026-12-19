import express from 'express';
import {
  createCropHandler,
  deleteCropHandler,
  getAllCropsHandler,
  updateCropHandler,
} from './crop.controller.ts';

export const cropRoutes = express.Router();

// Body parsing scoped to crop routes so app.ts only needs the mount line.
cropRoutes.use(express.json());

cropRoutes.post('/', createCropHandler);
cropRoutes.get('/', getAllCropsHandler);
cropRoutes.patch('/:id', updateCropHandler);
cropRoutes.delete('/:id', deleteCropHandler);

// Alias for src/routes/index.ts, which imports `cropRouter` (mounted at /api/v1/crop).
export const cropRouter = cropRoutes;
