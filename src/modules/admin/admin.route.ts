import express from 'express';
import { verifyAdmin, verifyToken } from '../../middlewares/auth.middleware.ts';
import { getAdminStatsHandler } from './admin.controller.ts';

export const adminRouter = express.Router();

adminRouter.use(express.json());

adminRouter.get('/stats', verifyToken, verifyAdmin, getAdminStatsHandler);
