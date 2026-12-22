import type { Request, Response } from 'express';
import * as userService from './user.service.ts';

/** Shared with the client's blocked-account banner — keep the wording in sync. */
export const BLOCKED_MESSAGE = 'Your account has been blocked by the admin.';

/**
 * Rejects the request with 403 when the acting account is blocked. The
 * requester is taken from the `X-User-Id` / `X-User-Email` headers the
 * dashboard sends, falling back to the identity fields the endpoint accepts in
 * its body (buyerEmail, userEmail, operatorEmail, userId, …). This API has no
 * auth layer yet, so a request that names nobody passes through unchecked.
 *
 * Returns `true` once the 403 response has been sent; callers should `return`.
 */
export async function rejectIfBlocked(
  req: Request,
  res: Response,
  bodyIdentity: { id?: unknown; email?: unknown },
): Promise<boolean> {
  const headerId = req.get('x-user-id')?.trim() || undefined;
  const headerEmail = req.get('x-user-email')?.trim() || undefined;
  const bodyId =
    typeof bodyIdentity.id === 'string' && bodyIdentity.id.trim()
      ? bodyIdentity.id.trim()
      : undefined;
  const bodyEmail =
    typeof bodyIdentity.email === 'string' && bodyIdentity.email.trim()
      ? bodyIdentity.email.trim()
      : undefined;

  const id = headerId ?? bodyId;
  const email = headerEmail ?? bodyEmail;
  if (!id && !email) return false;

  if (!(await userService.isBlocked({ id, email }))) return false;

  res.status(403).json({ success: false, message: BLOCKED_MESSAGE, data: null });
  return true;
}
