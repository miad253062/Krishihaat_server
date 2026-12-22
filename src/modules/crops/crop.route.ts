import express from 'express';
import {
  createCropHandler,
  deleteCropHandler,
  getAllCropsHandler,
  updateCropHandler,
} from './crop.controller.ts';
import { verifyToken, verifyAdmin } from '../../middlewares/auth.middleware.ts';

export const cropRoutes = express.Router();

cropRoutes.use(express.json());

cropRoutes.post('/', verifyToken, verifyAdmin, createCropHandler);
cropRoutes.get('/', getAllCropsHandler);
cropRoutes.patch('/:id', verifyToken, verifyAdmin, updateCropHandler);
cropRoutes.delete('/:id', verifyToken, verifyAdmin, deleteCropHandler);

export const cropRouter = cropRoutes;
