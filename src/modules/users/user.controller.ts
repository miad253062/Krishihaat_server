import type { Request, Response } from 'express';
import { ObjectId } from 'mongodb';
import * as userService from './user.service.ts';
import type { UserFilter, UserRole, UserUpdateInput } from './user.model.ts';

const USER_ROLES: readonly UserRole[] = ['user', 'operator', 'admin'];

const isUserRole = (value: unknown): value is UserRole =>
  typeof value === 'string' && (USER_ROLES as readonly string[]).includes(value);

const sendSuccess = <T>(res: Response, status: number, message: string, data: T): void => {
  res.status(status).json({ success: true, message, data });
};

const sendError = (res: Response, status: number, message: string): void => {
  res.status(status).json({ success: false, message, data: null });
};

/**
 * Identifies the logged-in admin behind a PATCH via the `X-User-Id` /
 * `X-User-Email` headers the Manage Users page sends. This API has no auth
 * layer yet, so it guards against accidental self-lockout only — it is not a
 * substitute for real request authentication.
 */
const isSelfRequest = async (req: Request, id: string): Promise<boolean> => {
  const requesterId = req.get('x-user-id');
  if (requesterId && requesterId === id) return true;

  const requesterEmail = req.get('x-user-email')?.trim().toLowerCase();
  if (!requesterEmail) return false;

  const targetEmail = await userService.getUserEmail(id);
  return !!targetEmail && targetEmail.toLowerCase() === requesterEmail;
};

export async function getAllUsersHandler(req: Request, res: Response): Promise<void> {
  try {
    const { search, role } = req.query;

    if (search !== undefined && typeof search !== 'string') {
      return sendError(res, 400, 'search must be a string');
    }
    if (role !== undefined && !isUserRole(role)) {
      return sendError(res, 400, `role must be one of: ${USER_ROLES.join(', ')}`);
    }

    const filter: UserFilter = {};
    if (typeof search === 'string' && search.trim()) filter.search = search.trim();
    if (role !== undefined) filter.role = role;

    const users = await userService.getAllUsers(filter);
    sendSuccess(res, 200, 'Users fetched successfully', users);
  } catch (error) {
    console.error('getAllUsers failed:', error);
    sendError(res, 500, 'Failed to fetch users');
  }
}

export async function updateUserHandler(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    if (typeof id !== 'string' || !ObjectId.isValid(id)) {
      return sendError(res, 400, 'Invalid user id');
    }

    const body = (req.body ?? {}) as Partial<UserUpdateInput>;
    const { role, isBlocked, isVerified } = body;

    if (role !== undefined && !isUserRole(role)) {
      return sendError(res, 400, `role must be one of: ${USER_ROLES.join(', ')}`);
    }
    if (isBlocked !== undefined && typeof isBlocked !== 'boolean') {
      return sendError(res, 400, 'isBlocked must be a boolean');
    }
    if (isVerified !== undefined && typeof isVerified !== 'boolean') {
      return sendError(res, 400, 'isVerified must be a boolean');
    }

    const payload: UserUpdateInput = {};
    if (role !== undefined) payload.role = role;
    if (isBlocked !== undefined) payload.isBlocked = isBlocked;
    if (isVerified !== undefined) payload.isVerified = isVerified;

    if (Object.keys(payload).length === 0) {
      return sendError(res, 400, 'No updatable fields provided');
    }

    // Nobody may change their own role or block themselves.
    const touchesSelf =
      (payload.role !== undefined || payload.isBlocked !== undefined) &&
      (await isSelfRequest(req, id));
    if (touchesSelf) {
      return sendError(res, 403, 'You cannot change your own role or block yourself.');
    }

    const updated = await userService.updateUser(id, payload);
    if (!updated) {
      return sendError(res, 404, 'User not found');
    }

    sendSuccess(res, 200, 'User updated successfully', updated);
  } catch (error) {
    console.error('updateUser failed:', error);
    sendError(res, 500, 'Failed to update user');
  }
}
