import type { Request, Response } from 'express';
import * as operatorService from './operator.service.ts';

const sendSuccess = <T>(res: Response, status: number, message: string, data: T): void => {
  res.status(status).json({ success: true, message, data });
};

const sendError = (res: Response, status: number, message: string): void => {
  res.status(status).json({ success: false, message, data: null });
};

export async function getOperatorStatsHandler(req: Request, res: Response): Promise<void> {
  try {
    const { operatorEmail } = req.query;
    if (typeof operatorEmail !== 'string' || !operatorEmail.trim()) {
      return sendError(res, 400, 'operatorEmail is required');
    }

    const stats = await operatorService.getOperatorStats(operatorEmail.trim());
    sendSuccess(res, 200, 'Operator stats fetched successfully', stats);
  } catch (error) {
    console.error('getOperatorStats failed:', error);
    sendError(res, 500, 'Internal server error');
  }
}
