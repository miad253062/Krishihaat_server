import express from 'express';
import { getAdminStatsHandler } from './admin.controller.ts';

export const adminRouter = express.Router();

adminRouter.use(express.json());

adminRouter.get('/stats', getAdminStatsHandler);
