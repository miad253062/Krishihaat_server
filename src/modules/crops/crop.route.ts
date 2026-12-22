import express from 'express';
import {
  createCropHandler,
  deleteCropHandler,
  getAllCropsHandler,
  updateCropHandler,
} from './crop.controller.ts';

export const cropRoutes = express.Router();

cropRoutes.use(express.json());

cropRoutes.post('/', createCropHandler);
cropRoutes.get('/', getAllCropsHandler);
cropRoutes.patch('/:id', updateCropHandler);
cropRoutes.delete('/:id', deleteCropHandler);

export const cropRouter = cropRoutes;
