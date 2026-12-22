import type { ObjectId } from 'mongodb';

export type BatchStatus = 'open' | 'dispatched' | 'delivered' | 'cancelled';

export type BatchSort = 'price-asc' | 'price-desc' | 'harvest-asc';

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

export type BatchPage = {
  batches: BatchDocument[];
  total: number;
  page: number;
  totalPages: number;
};
