import express from 'express';
import { getAdminStatsHandler } from './admin.controller.ts';
import { verifyToken, verifyAdmin } from '../../middlewares/auth.middleware.ts';

export const adminRouter = express.Router();

adminRouter.use(express.json());

adminRouter.get('/stats', verifyToken, verifyAdmin, getAdminStatsHandler);
