import { db } from '../../config/db.ts';
import type { BatchDocument } from '../batches/batch.model.ts';

// Only the fields the assistant needs to answer a question.
export type OpenBatch = Pick<
  BatchDocument,
  'cropName' | 'title' | 'pricePerKg' | 'availableKg' | 'district' | 'farmName'
>;

// The one rule the model must always follow.
export const SYSTEM_INSTRUCTION =
  "You are KrishiHaat's helpful agricultural assistant. " +
   'Reply in plain text without Markdown bold asterisks.' +
   'For pre-orders, tell users to go to Harvest Batches, open a batch, and click Pre-Order.' +
  'Answer using only the live harvest batch data provided with each question. ' +
  'If a crop is not in that data, politely tell the user it is not available right now.';

// Harvest batches buyers can order right now.
export async function getOpenBatchesForAi(): Promise<OpenBatch[]> {
  return db
    .collection<BatchDocument>('batches')
    .find({ status: 'open', availableKg: { $gt: 0 } })
    .project<OpenBatch>({
      cropName: 1,
      title: 1,
      pricePerKg: 1,
      availableKg: 1,
      district: 1,
      farmName: 1,
    })
    .limit(50)
    .toArray();
}
