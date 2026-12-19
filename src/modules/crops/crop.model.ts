import type { ObjectId } from 'mongodb';

export type CropCategory =
  | 'Fruit'
  | 'Vegetable'
  | 'Rice & Grain'
  | 'Fish'
  | 'Honey & Dairy'
  | 'Spice';

export type CropUnit = 'kg' | 'litre' | 'piece' | 'dozen' | 'bunch' | 'bundle';

// Type alias (not interface) so it satisfies mongodb's `Document` constraint.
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

/** Fields accepted when creating a crop. */
export type CropInput = {
  name: string;
  category: CropCategory;
  defaultUnit: CropUnit;
  image?: string;
  description?: string;
  isActive?: boolean;
};

/** Allowed update fields — all optional so PATCH can send any subset. */
export type CropUpdateInput = Partial<CropInput>;

/** Optional filters for getAllCrops. */
export type CropFilter = {
  isActive?: boolean;
  category?: CropCategory;
};
