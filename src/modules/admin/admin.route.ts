import express from 'express';
import { getAdminStatsHandler } from './admin.controller.ts';

export const adminRouter = express.Router();

// Body parsing scoped to admin routes so app.ts only needs the mount line.
adminRouter.use(express.json());

adminRouter.get('/stats', getAdminStatsHandler);
