import type { ObjectId } from 'mongodb';

export type BatchStatus = 'open' | 'dispatched' | 'delivered' | 'cancelled';

/** Sort options accepted by `GET /api/v1/batch` — default is newest first. */
export type BatchSort = 'price-asc' | 'price-desc' | 'harvest-asc';

// Mirrors the `batches` collection in the `krishihaat` DB. `cropName` and
// `category` are denormalized from the crop when the batch is created.
export type BatchDocument = {
  _id?: ObjectId;
  cropId: ObjectId;
  cropName: string;
  category: string;
  title: string;
  description: string;
  image?: string;
  district: string;
  harvestDate: Date;
  totalKg: number;
  availableKg: number;
  pricePerKg: number;
  minOrderKg: number;
  deliveryCharge: number;
  status: BatchStatus;
  operatorName: string;
  operatorEmail: string;
  farmName: string;
  createdAt: Date;
  updatedAt: Date;
};

/**
 * Fields accepted when creating a batch. `cropName`, `category`, `availableKg`
 * and `status` are filled in by the service; `cropId` and `harvestDate` arrive
 * as JSON strings and are converted on write.
 */
export type BatchInput = {
  cropId: string;
  title: string;
  description: string;
  image?: string;
  district: string;
  harvestDate: string;
  totalKg: number;
  pricePerKg: number;
  minOrderKg: number;
  deliveryCharge: number;
  operatorName: string;
  operatorEmail: string;
  farmName: string;
};

/** Allowed update fields — all optional so PATCH can send any subset. */
export type BatchUpdateInput = {
  title?: string;
  description?: string;
  image?: string;
  district?: string;
  harvestDate?: string;
  totalKg?: number;
  pricePerKg?: number;
  minOrderKg?: number;
  deliveryCharge?: number;
  farmName?: string;
};

/** Optional filters for getAllBatches (`page`/`limit` default to 1/9). */
export type BatchQueryFilter = {
  search?: string;
  category?: string;
  district?: string;
  sort?: BatchSort;
  status?: BatchStatus;
  operatorEmail?: string;
  page?: number;
  limit?: number;
};

/** Paged result returned by getAllBatches. */
export type BatchPage = {
  batches: BatchDocument[];
  total: number;
  page: number;
  totalPages: number;
};
