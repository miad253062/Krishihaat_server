import type { Request, Response } from 'express';
import { ObjectId } from 'mongodb';
import { rejectIfBlocked } from '../users/block-guard.ts';
import * as batchService from './batch.service.ts';
import { BatchServiceError } from './batch.service.ts';
import type {
  BatchInput,
  BatchQueryFilter,
  BatchSort,
  BatchStatus,
  BatchUpdateInput,
} from './batch.model.ts';

const BATCH_STATUSES: readonly BatchStatus[] = ['open', 'dispatched', 'delivered', 'cancelled'];
const BATCH_SORTS: readonly BatchSort[] = ['price-asc', 'price-desc', 'harvest-asc'];

const isBatchStatus = (value: unknown): value is BatchStatus =>
  typeof value === 'string' && (BATCH_STATUSES as readonly string[]).includes(value);

const isBatchSort = (value: unknown): value is BatchSort =>
  typeof value === 'string' && (BATCH_SORTS as readonly string[]).includes(value);

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;

const isPositiveNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0;

const isDateString = (value: unknown): value is string =>
  typeof value === 'string' && !Number.isNaN(Date.parse(value));

/**
 * Strictly-future check: anything at or before today's UTC midnight is
 * rejected, so a harvest dated today or in the past gets a 400.
 */
const isFutureDate = (value: string): boolean => {
  const timestamp = Date.parse(value);
  if (Number.isNaN(timestamp)) return false;
  const now = new Date();
  const startOfTodayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return timestamp > startOfTodayUtc;
};

const sendSuccess = <T>(res: Response, status: number, message: string, data: T): void => {
  res.status(status).json({ success: true, message, data });
};

const sendError = (res: Response, status: number, message: string): void => {
  res.status(status).json({ success: false, message, data: null });
};

/** Maps business-rule failures to their status code; everything else is a 500. */
const sendCaughtError = (res: Response, error: unknown, label: string): void => {
  if (error instanceof BatchServiceError) {
    sendError(res, error.status, error.message);
    return;
  }
  console.error(`${label} failed:`, error);
  sendError(res, 500, 'Internal server error');
};

export async function createBatchHandler(req: Request, res: Response): Promise<void> {
  try {
    const body = (req.body ?? {}) as Partial<BatchInput>;
    const { cropId, title, description, image, district, harvestDate, operatorName, operatorEmail, farmName } = body;

    if (await rejectIfBlocked(req, res, { email: operatorEmail })) return;

    if (!isNonEmptyString(cropId)) return sendError(res, 400, 'cropId is required');
    if (!isNonEmptyString(title)) return sendError(res, 400, 'title is required');
    if (!isNonEmptyString(description)) return sendError(res, 400, 'description is required');
    if (!isNonEmptyString(district)) return sendError(res, 400, 'district is required');
    if (!isDateString(harvestDate)) return sendError(res, 400, 'harvestDate must be a valid date string');
    if (!isFutureDate(harvestDate)) return sendError(res, 400, 'harvestDate must be a future date');
    if (!isNonEmptyString(operatorName)) return sendError(res, 400, 'operatorName is required');
    if (!isNonEmptyString(operatorEmail)) return sendError(res, 400, 'operatorEmail is required');
    if (!isNonEmptyString(farmName)) return sendError(res, 400, 'farmName is required');
    if (image !== undefined && typeof image !== 'string') {
      return sendError(res, 400, 'image must be a string');
    }
    if (!isPositiveNumber(body.totalKg)) return sendError(res, 400, 'totalKg must be a positive number');
    if (!isPositiveNumber(body.pricePerKg)) return sendError(res, 400, 'pricePerKg must be a positive number');
    if (!isPositiveNumber(body.minOrderKg)) return sendError(res, 400, 'minOrderKg must be a positive number');
    if (!isPositiveNumber(body.deliveryCharge)) return sendError(res, 400, 'deliveryCharge must be a positive number');

    const batch = await batchService.createBatch({
      cropId,
      title,
      description,
      image,
      district,
      harvestDate,
      totalKg: body.totalKg,
      pricePerKg: body.pricePerKg,
      minOrderKg: body.minOrderKg,
      deliveryCharge: body.deliveryCharge,
      operatorName,
      operatorEmail,
      farmName,
    });
    sendSuccess(res, 201, 'Batch created successfully', batch);
  } catch (error) {
    sendCaughtError(res, error, 'createBatch');
  }
}

export async function getAllBatchesHandler(req: Request, res: Response): Promise<void> {
  try {
    const q = req.query as Record<string, unknown>;
    const filter: BatchQueryFilter = {};

    if (q.search !== undefined) {
      if (!isNonEmptyString(q.search)) return sendError(res, 400, 'search must be a non-empty string');
      filter.search = q.search.trim();
    }
    if (q.category !== undefined) {
      if (!isNonEmptyString(q.category)) return sendError(res, 400, 'category must be a non-empty string');
      filter.category = q.category.trim();
    }
    if (q.district !== undefined) {
      if (!isNonEmptyString(q.district)) return sendError(res, 400, 'district must be a non-empty string');
      filter.district = q.district.trim();
    }
    if (q.status !== undefined) {
      if (!isBatchStatus(q.status)) {
        return sendError(res, 400, `status must be one of: ${BATCH_STATUSES.join(', ')}`);
      }
      filter.status = q.status;
    }
    if (q.operatorEmail !== undefined) {
      if (!isNonEmptyString(q.operatorEmail)) return sendError(res, 400, 'operatorEmail must be a non-empty string');
      filter.operatorEmail = q.operatorEmail.trim();
    }
    if (q.sort !== undefined) {
      if (!isBatchSort(q.sort)) {
        return sendError(res, 400, `sort must be one of: ${BATCH_SORTS.join(', ')}`);
      }
      filter.sort = q.sort;
    }
    if (q.page !== undefined) {
      const page = Number(q.page);
      if (!Number.isInteger(page) || page < 1) return sendError(res, 400, 'page must be a positive integer');
      filter.page = page;
    }
    if (q.limit !== undefined) {
      const limit = Number(q.limit);
      if (!Number.isInteger(limit) || limit < 1) return sendError(res, 400, 'limit must be a positive integer');
      filter.limit = limit;
    }

    const result = await batchService.getAllBatches(filter);
    sendSuccess(res, 200, 'Batches fetched successfully', result);
  } catch (error) {
    sendCaughtError(res, error, 'getAllBatches');
  }
}

export async function getBatchByIdHandler(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    if (typeof id !== 'string' || !ObjectId.isValid(id)) {
      return sendError(res, 400, 'Invalid batch id');
    }

    const batch = await batchService.getBatchById(id);
    if (!batch) return sendError(res, 404, 'Batch not found');

    sendSuccess(res, 200, 'Batch fetched successfully', batch);
  } catch (error) {
    sendCaughtError(res, error, 'getBatchById');
  }
}

export async function updateBatchHandler(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    if (typeof id !== 'string' || !ObjectId.isValid(id)) {
      return sendError(res, 400, 'Invalid batch id');
    }

    // Batch updates carry no identity in the body — only the X-User-* headers.
    if (await rejectIfBlocked(req, res, {})) return;

    const body = (req.body ?? {}) as Partial<BatchUpdateInput>;

    if (body.title !== undefined && !isNonEmptyString(body.title)) {
      return sendError(res, 400, 'title must be a non-empty string');
    }
    if (body.description !== undefined && !isNonEmptyString(body.description)) {
      return sendError(res, 400, 'description must be a non-empty string');
    }
    if (body.image !== undefined && typeof body.image !== 'string') {
      return sendError(res, 400, 'image must be a string');
    }
    if (body.district !== undefined && !isNonEmptyString(body.district)) {
      return sendError(res, 400, 'district must be a non-empty string');
    }
    if (body.harvestDate !== undefined && !isDateString(body.harvestDate)) {
      return sendError(res, 400, 'harvestDate must be a valid date string');
    }
    if (body.harvestDate !== undefined && !isFutureDate(body.harvestDate)) {
      return sendError(res, 400, 'harvestDate must be a future date');
    }
    if (body.farmName !== undefined && !isNonEmptyString(body.farmName)) {
      return sendError(res, 400, 'farmName must be a non-empty string');
    }
    if (body.totalKg !== undefined && !isPositiveNumber(body.totalKg)) {
      return sendError(res, 400, 'totalKg must be a positive number');
    }
    if (body.pricePerKg !== undefined && !isPositiveNumber(body.pricePerKg)) {
      return sendError(res, 400, 'pricePerKg must be a positive number');
    }
    if (body.minOrderKg !== undefined && !isPositiveNumber(body.minOrderKg)) {
      return sendError(res, 400, 'minOrderKg must be a positive number');
    }
    if (body.deliveryCharge !== undefined && !isPositiveNumber(body.deliveryCharge)) {
      return sendError(res, 400, 'deliveryCharge must be a positive number');
    }

    const payload: BatchUpdateInput = {};
    if (body.title !== undefined) payload.title = body.title;
    if (body.description !== undefined) payload.description = body.description;
    if (body.image !== undefined) payload.image = body.image;
    if (body.district !== undefined) payload.district = body.district;
    if (body.harvestDate !== undefined) payload.harvestDate = body.harvestDate;
    if (body.totalKg !== undefined) payload.totalKg = body.totalKg;
    if (body.pricePerKg !== undefined) payload.pricePerKg = body.pricePerKg;
    if (body.minOrderKg !== undefined) payload.minOrderKg = body.minOrderKg;
    if (body.deliveryCharge !== undefined) payload.deliveryCharge = body.deliveryCharge;
    if (body.farmName !== undefined) payload.farmName = body.farmName;

    if (Object.keys(payload).length === 0) {
      return sendError(res, 400, 'No updatable fields provided');
    }

    const updated = await batchService.updateBatch(id, payload);
    if (!updated) return sendError(res, 404, 'Batch not found');

    sendSuccess(res, 200, 'Batch updated successfully', updated);
  } catch (error) {
    sendCaughtError(res, error, 'updateBatch');
  }
}

export async function updateBatchStatusHandler(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    if (typeof id !== 'string' || !ObjectId.isValid(id)) {
      return sendError(res, 400, 'Invalid batch id');
    }

    // Status changes carry no identity in the body — only the X-User-* headers.
    if (await rejectIfBlocked(req, res, {})) return;

    const body = (req.body ?? {}) as { status?: unknown };
    if (!isBatchStatus(body.status)) {
      return sendError(res, 400, `status must be one of: ${BATCH_STATUSES.join(', ')}`);
    }

    const updated = await batchService.updateBatchStatus(id, body.status);
    if (!updated) return sendError(res, 404, 'Batch not found');

    sendSuccess(res, 200, 'Batch status updated successfully', updated);
  } catch (error) {
    sendCaughtError(res, error, 'updateBatchStatus');
  }
}

export async function deleteBatchHandler(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    if (typeof id !== 'string' || !ObjectId.isValid(id)) {
      return sendError(res, 400, 'Invalid batch id');
    }

    const deleted = await batchService.deleteBatch(id);
    if (!deleted) return sendError(res, 404, 'Batch not found');

    sendSuccess(res, 200, 'Batch deleted successfully', null);
  } catch (error) {
    sendCaughtError(res, error, 'deleteBatch');
  }
}
