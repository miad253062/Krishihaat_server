import type { Request, Response } from 'express';
import * as adminService from './admin.service.ts';

const sendSuccess = <T>(res: Response, status: number, message: string, data: T): void => {
  res.status(status).json({ success: true, message, data });
};

const sendError = (res: Response, status: number, message: string): void => {
  res.status(status).json({ success: false, message, data: null });
};

export async function getAdminStatsHandler(_req: Request, res: Response): Promise<void> {
  try {
    const stats = await adminService.getAdminStats();
    sendSuccess(res, 200, 'Admin dashboard stats retrieved successfully', stats);
  } catch (error) {
    console.error('getAdminStats failed:', error);
    sendError(res, 500, 'Internal server error');
  }
}
