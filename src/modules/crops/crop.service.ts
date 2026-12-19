import { ObjectId, type Filter } from 'mongodb';
import { db } from '../../config/db.ts';
import type { CropDocument, CropFilter, CropInput, CropUpdateInput } from './crop.model.ts';

const crops = () => db.collection<CropDocument>('crops');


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

  const result = await crops().deleteOne({ _id: new ObjectId(id) });
  return result.deletedCount === 1;
}
