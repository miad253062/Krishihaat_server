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
  isVerified: 1,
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

  // `role`, `isBlocked` and `isVerified` are the only writable fields (plus `updatedAt`).
  return users().findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { ...payload, updatedAt: new Date() } },
    { returnDocument: 'after', projection: USER_PROJECTION },
  );
}


/** Minimal lookup so the controller can compare the requester's email with the target user. */
export async function getUserEmail(id: string): Promise<string | null> {
  if (!ObjectId.isValid(id)) return null;

  const user = await users().findOne({ _id: new ObjectId(id) }, { projection: { email: 1 } });
  return user?.email ?? null;
}


/**
 * Whether the account behind `id` (preferred) or `email` has been blocked by an
 * admin. Unknown or missing identifiers count as not blocked — this API has no
 * auth layer yet, so the guard only fires when the request actually names a
 * blocked account.
 */
export async function isBlocked(identity: { id?: string; email?: string }): Promise<boolean> {
  const { id, email } = identity;

  if (id && ObjectId.isValid(id)) {
    const byId = await users().findOne({ _id: new ObjectId(id) }, { projection: { isBlocked: 1 } });
    if (byId) return byId.isBlocked === true;
  }

  const trimmedEmail = email?.trim();
  if (trimmedEmail) {
    const exactEmail = new RegExp(`^${escapeRegex(trimmedEmail)}$`, 'i');
    const byEmail = await users().findOne({ email: exactEmail }, { projection: { isBlocked: 1 } });
    return byEmail?.isBlocked === true;
  }

  return false;
}
