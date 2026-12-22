import type { ObjectId } from 'mongodb';

export type CropCategory =
  | 'Fruit'
  | 'Vegetable'
  | 'Rice & Grain'
  | 'Fish'
  | 'Honey & Dairy'
  | 'Spice';

export type CropUnit = 'kg' | 'litre' | 'piece' | 'dozen' | 'bunch' | 'bundle';

export type CropDocument = {
  _id?: ObjectId;
  name: string;
  category: CropCategory;
  image?: string;
  description?: string;
  defaultUnit: CropUnit;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
};

export type CropInput = {
  name: string;
  category: CropCategory;
  defaultUnit: CropUnit;
  image?: string;
  description?: string;
  isActive?: boolean;
};

export type CropUpdateInput = Partial<CropInput>;

export type CropFilter = {
  isActive?: boolean;
  category?: CropCategory;
};
