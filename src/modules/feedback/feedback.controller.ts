import type { Request, Response } from 'express';
import { rejectIfBlocked } from '../users/block-guard.ts';
import * as feedbackService from './feedback.service.ts';
import { FeedbackServiceError } from './feedback.service.ts';
import type { FeedbackInput, FeedbackQueryFilter } from './feedback.model.ts';

const sendSuccess = <T>(res: Response, status: number, message: string, data: T): void => {
  res.status(status).json({ success: true, message, data });
};

const sendError = (res: Response, status: number, message: string): void => {
  res.status(status).json({ success: false, message, data: null });
};

/** Maps business-rule failures to their status code; everything else is a 500. */
const sendCaughtError = (res: Response, error: unknown, label: string): void => {
  if (error instanceof FeedbackServiceError) {
    sendError(res, error.status, error.message);
    return;
  }
  console.error(`${label} failed:`, error);
  sendError(res, 500, 'Internal server error');
};

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;

export async function createFeedbackHandler(req: Request, res: Response): Promise<void> {
  try {
    const body = (req.body ?? {}) as Partial<FeedbackInput>;

    if (await rejectIfBlocked(req, res, { id: body.userId, email: body.userEmail })) return;

    if (!isNonEmptyString(body.batchId)) return sendError(res, 400, 'batchId is required');
    if (body.type !== 'feedback' && body.type !== 'complaint') {
      return sendError(res, 400, 'type must be "feedback" or "complaint"');
    }
    if (!isNonEmptyString(body.message)) return sendError(res, 400, 'message is required');
    if (!isNonEmptyString(body.userName)) return sendError(res, 400, 'userName is required');
    if (!isNonEmptyString(body.userEmail)) return sendError(res, 400, 'userEmail is required');
    if (
      body.userId !== undefined &&
      body.userId !== null &&
      typeof body.userId !== 'string'
    ) {
      return sendError(res, 400, 'userId must be a string');
    }

    const notice = await feedbackService.createFeedback({
      batchId: body.batchId.trim(),
      type: body.type,
      message: body.message.trim(),
      userId: isNonEmptyString(body.userId) ? body.userId.trim() : null,
      userName: body.userName.trim(),
      userEmail: body.userEmail.trim(),
    });

    sendSuccess(res, 201, 'Notice submitted successfully', notice);
  } catch (error) {
    sendCaughtError(res, error, 'createFeedback');
  }
}

export async function getFeedbackHandler(req: Request, res: Response): Promise<void> {
  try {
    const q = req.query as Record<string, unknown>;
    const filter: FeedbackQueryFilter = {};

    if (q.batchId !== undefined) {
      if (!isNonEmptyString(q.batchId)) return sendError(res, 400, 'batchId must be a non-empty string');
      filter.batchId = q.batchId.trim();
    }
    if (q.type !== undefined) {
      if (q.type !== 'feedback' && q.type !== 'complaint') {
        return sendError(res, 400, 'type must be "feedback" or "complaint"');
      }
      filter.type = q.type;
    }
    if (q.limit !== undefined) {
      const limit = Number(q.limit);
      if (!Number.isInteger(limit) || limit < 1) {
        return sendError(res, 400, 'limit must be a positive integer');
      }
      filter.limit = limit;
    }

    const notices = await feedbackService.getNotices(filter);
    sendSuccess(res, 200, 'Feedback notices retrieved', notices);
  } catch (error) {
    sendCaughtError(res, error, 'getFeedback');
  }
}

export async function deleteFeedbackHandler(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    if (typeof id !== 'string' || !id.trim()) {
      return sendError(res, 400, 'Invalid feedback id');
    }

    await feedbackService.deleteNotice(id.trim());
    sendSuccess(res, 200, 'Notice deleted successfully', null);
  } catch (error) {
    sendCaughtError(res, error, 'deleteFeedback');
  }
}
