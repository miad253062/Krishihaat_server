import express from 'express';
import { verifyAdmin, verifyToken } from '../../middlewares/auth.middleware.ts';
import {
  createCropHandler,
  deleteCropHandler,
  getAllCropsHandler,
  updateCropHandler,
} from './crop.controller.ts';

export const cropRoutes = express.Router();

cropRoutes.use(express.json());

cropRoutes.post('/', verifyToken, verifyAdmin, createCropHandler);
cropRoutes.get('/', getAllCropsHandler);
cropRoutes.patch('/:id', verifyToken, verifyAdmin, updateCropHandler);
cropRoutes.delete('/:id', verifyToken, verifyAdmin, deleteCropHandler);

export const cropRouter = cropRoutes;
