import type { ObjectId } from 'mongodb';

export type UserRole = 'user' | 'operator' | 'admin';

export type UserDocument = {
  _id?: ObjectId;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  isBlocked?: boolean;
  isVerified?: boolean;
  image?: string;
  createdAt: Date;
  updatedAt: Date;
};

export type UserFilter = {
  search?: string;
  role?: UserRole;
};

export type UserUpdateInput = {
  role?: UserRole;
  isBlocked?: boolean;
  isVerified?: boolean;
};
