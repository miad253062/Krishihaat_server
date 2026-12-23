import { ObjectId, type Filter } from 'mongodb';
import { db } from '../../config/db.ts';
import type { BatchDocument } from '../batches/batch.model.ts';
import type { CropDocument, CropFilter, CropInput, CropUpdateInput } from './crop.model.ts';

const crops = () => db.collection<CropDocument>('crops');
const batches = () => db.collection<BatchDocument>('batches');

export class CropServiceError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}


export async function createCrop(payload: CropInput): Promise<CropDocument> {
  const now = new Date();
  const doc: Omit<CropDocument, '_id'> = {
    name: payload.name,
    category: payload.category,
    defaultUnit: payload.defaultUnit,
    isActive: payload.isActive ?? true,
    createdAt: now,
    updatedAt: now,
  };
  if (payload.image !== undefined) doc.image = payload.image;
  if (payload.description !== undefined) doc.description = payload.description;

  const result = await crops().insertOne(doc);
  return { ...doc, _id: result.insertedId };
}


export async function getAllCrops(filter: CropFilter = {}): Promise<CropDocument[]> {
  return crops().find(filter as Filter<CropDocument>).toArray();
}


export async function updateCrop(id: string, payload: CropUpdateInput): Promise<CropDocument | null> {
  if (!ObjectId.isValid(id)) return null;

  return crops().findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { ...payload, updatedAt: new Date() } },
    { returnDocument: 'after' },
  );
}


export async function deleteCrop(id: string): Promise<boolean> {
  if (!ObjectId.isValid(id)) return false;

  const cropId = new ObjectId(id);

  const usedByBatch = await batches().countDocuments({ cropId }, { limit: 1 });
  if (usedByBatch > 0) {
    throw new CropServiceError(
      409,
      'This crop is referenced by harvest batches and cannot be deleted.',
    );
  }

  const result = await crops().deleteOne({ _id: cropId });
  return result.deletedCount === 1;
}
