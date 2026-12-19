import { ObjectId, type Filter } from 'mongodb';
import { db } from '../../config/db.ts';
import type { UserDocument, UserFilter, UserUpdateInput } from './user.model.ts';

const users = () => db.collection<UserDocument>('user');

/** Only expose the fields the Manage Users API returns — never account/session secrets. */
const USER_PROJECTION = {
  name: 1,
  email: 1,
  phone: 1,
  role: 1,
  isBlocked: 1,
  image: 1,
  createdAt: 1,
  updatedAt: 1,
};

/** Escapes user input so characters like `(` can't break the regex. */
const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');


export async function getAllUsers(filter: UserFilter = {}): Promise<UserDocument[]> {
  const query: Filter<UserDocument> = {};

  if (filter.role !== undefined) query.role = filter.role;

  if (filter.search) {
    const search = new RegExp(escapeRegex(filter.search), 'i');
    query.$or = [{ name: search }, { email: search }, { phone: search }];
  }

  return users()
    .find(query, { projection: USER_PROJECTION })
    .sort({ createdAt: -1 })
    .toArray();
}


export async function updateUser(id: string, payload: UserUpdateInput): Promise<UserDocument | null> {
  if (!ObjectId.isValid(id)) return null;

  return users().findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { ...payload, updatedAt: new Date() } },
    { returnDocument: 'after', projection: USER_PROJECTION },
  );
}
