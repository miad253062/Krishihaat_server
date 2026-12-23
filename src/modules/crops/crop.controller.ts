import type { Request, Response } from 'express';
import { ObjectId } from 'mongodb';
import * as cropService from './crop.service.ts';
import type { CropCategory, CropFilter, CropInput, CropUnit, CropUpdateInput } from './crop.model.ts';

const CROP_CATEGORIES: readonly CropCategory[] = [
  'Fruit',
  'Vegetable',
  'Rice & Grain',
  'Fish',
  'Honey & Dairy',
  'Spice',
];
const CROP_UNITS: readonly CropUnit[] = ['kg', 'litre', 'piece', 'dozen', 'bunch', 'bundle'];

const isCropCategory = (value: unknown): value is CropCategory =>
  typeof value === 'string' && (CROP_CATEGORIES as readonly string[]).includes(value);

const isCropUnit = (value: unknown): value is CropUnit =>
  typeof value === 'string' && (CROP_UNITS as readonly string[]).includes(value);

const sendSuccess = <T>(res: Response, status: number, message: string, data: T): void => {
  res.status(status).json({ success: true, message, data });
};

const sendError = (res: Response, status: number, message: string): void => {
  res.status(status).json({ success: false, message, data: null });
};

export async function createCropHandler(req: Request, res: Response): Promise<void> {
  try {
    const body = (req.body ?? {}) as Partial<CropInput>;
    const { name, category, image, description, defaultUnit, isActive } = body;

    if (typeof name !== 'string' || !name.trim()) {
      return sendError(res, 400, 'name is required');
    }
    if (!isCropCategory(category)) {
      return sendError(res, 400, `category must be one of: ${CROP_CATEGORIES.join(', ')}`);
    }
    if (!isCropUnit(defaultUnit)) {
      return sendError(res, 400, `defaultUnit must be one of: ${CROP_UNITS.join(', ')}`);
    }
    if (image !== undefined && typeof image !== 'string') {
      return sendError(res, 400, 'image must be a string');
    }
    if (description !== undefined && typeof description !== 'string') {
      return sendError(res, 400, 'description must be a string');
    }
    if (isActive !== undefined && typeof isActive !== 'boolean') {
      return sendError(res, 400, 'isActive must be a boolean');
    }

    const crop = await cropService.createCrop({
      name,
      category,
      defaultUnit,
      image,
      description,
      isActive,
    });
    sendSuccess(res, 201, 'Crop created successfully', crop);
  } catch (error) {
    console.error('createCrop failed:', error);
    sendError(res, 500, 'Failed to create crop');
  }
}

export async function getAllCropsHandler(req: Request, res: Response): Promise<void> {
  try {
    const filter: CropFilter = {};
    const { isActive } = req.query;

    if (isActive !== undefined) {
      if (isActive !== 'true' && isActive !== 'false') {
        return sendError(res, 400, 'isActive must be "true" or "false"');
      }
      filter.isActive = isActive === 'true';
    }

    const crops = await cropService.getAllCrops(filter);
    sendSuccess(res, 200, 'Crops fetched successfully', crops);
  } catch (error) {
    console.error('getAllCrops failed:', error);
    sendError(res, 500, 'Failed to fetch crops');
  }
}

export async function updateCropHandler(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    if (typeof id !== 'string' || !ObjectId.isValid(id)) {
      return sendError(res, 400, 'Invalid crop id');
    }

    const body = (req.body ?? {}) as Partial<CropInput>;
    const { name, category, image, description, defaultUnit, isActive } = body;

    if (name !== undefined && (typeof name !== 'string' || !name.trim())) {
      return sendError(res, 400, 'name must be a non-empty string');
    }
    if (category !== undefined && !isCropCategory(category)) {
      return sendError(res, 400, `category must be one of: ${CROP_CATEGORIES.join(', ')}`);
    }
    if (defaultUnit !== undefined && !isCropUnit(defaultUnit)) {
      return sendError(res, 400, `defaultUnit must be one of: ${CROP_UNITS.join(', ')}`);
    }
    if (image !== undefined && typeof image !== 'string') {
      return sendError(res, 400, 'image must be a string');
    }
    if (description !== undefined && typeof description !== 'string') {
      return sendError(res, 400, 'description must be a string');
    }
    if (isActive !== undefined && typeof isActive !== 'boolean') {
      return sendError(res, 400, 'isActive must be a boolean');
    }

    const payload: CropUpdateInput = {};
    if (name !== undefined) payload.name = name;
    if (category !== undefined) payload.category = category;
    if (image !== undefined) payload.image = image;
    if (description !== undefined) payload.description = description;
    if (defaultUnit !== undefined) payload.defaultUnit = defaultUnit;
    if (isActive !== undefined) payload.isActive = isActive;

    if (Object.keys(payload).length === 0) {
      return sendError(res, 400, 'No updatable fields provided');
    }

    const updated = await cropService.updateCrop(id, payload);
    if (!updated) {
      return sendError(res, 404, 'Crop not found');
    }

    sendSuccess(res, 200, 'Crop updated successfully', updated);
  } catch (error) {
    console.error('updateCrop failed:', error);
    sendError(res, 500, 'Failed to update crop');
  }
}

export async function deleteCropHandler(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    if (typeof id !== 'string' || !ObjectId.isValid(id)) {
      return sendError(res, 400, 'Invalid crop id');
    }

    const deleted = await cropService.deleteCrop(id);
    if (!deleted) {
      return sendError(res, 404, 'Crop not found');
    }

    sendSuccess(res, 200, 'Crop deleted successfully', null);
  } catch (error) {
    if (error instanceof cropService.CropServiceError) {
      return sendError(res, error.status, error.message);
    }
    console.error('deleteCrop failed:', error);
    sendError(res, 500, 'Failed to delete crop');
  }
}
