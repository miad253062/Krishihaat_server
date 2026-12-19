import type { ObjectId } from 'mongodb';

export type UserRole = 'user' | 'operator' | 'admin';

// Mirrors BetterAuth's `user` collection (the `krishihaat` DB) plus the
// Manage Users fields. Passwords/tokens live in `account`/`session`, never here.
export type UserDocument = {
  _id?: ObjectId;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  /** BetterAuth has no ban feature enabled, so blocking is tracked here. Defaults to `false`. */
  isBlocked?: boolean;
  /** BetterAuth's own flag; operators must be verified before posting batches. Defaults to `false`. */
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
