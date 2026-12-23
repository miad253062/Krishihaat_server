import type { NextFunction, Request, Response } from 'express';
import { fromNodeHeaders } from 'better-auth/node';
import { auth } from '../config/auth.ts';
import { db } from '../config/db.ts';

type DbUser = {
  email: string;
  role?: string;
  isVerified?: boolean;
  isBlocked?: boolean;
};

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        role: string;
        isVerified: boolean;
        isBlocked: boolean;
      };
    }
  }
}

// Loads the account from the "user" collection using the email verifyToken attached.
async function findDbUser(req: Request): Promise<DbUser | null> {
  const email = req.user?.email;
  if (!email) return null;
  return db.collection<DbUser>('user').findOne({ email });
}

// Confirms the BetterAuth session cookie is valid and puts the user on the request.
export async function verifyToken(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });

    if (!session?.user) {
      res.status(401).json({ success: false, message: 'Unauthorized', data: null });
      return;
    }

    req.user = {
      id: session.user.id,
      email: session.user.email,
      role: session.user.role ?? 'user',
      isVerified: session.user.isVerified ?? false,
      isBlocked: session.user.isBlocked ?? false,
    };

    next();
  } catch (error) {
    console.error('verifyToken failed:', error);
    res.status(401).json({ success: false, message: 'Unauthorized', data: null });
  }
}

// Allows only active end users (role "user").
export async function verifyUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  const user = await findDbUser(req);

  if (!user || user.isBlocked || (user.role ?? '').toLowerCase() !== 'user') {
    res.status(403).json({ success: false, message: 'Forbidden', data: null });
    return;
  }

  next();
}

// Allows only operators; writing (create/update) also requires admin verification.
export async function verifyOperator(req: Request, res: Response, next: NextFunction): Promise<void> {
  const user = await findDbUser(req);

  if (!user || user.isBlocked || (user.role ?? '').toLowerCase() !== 'operator') {
    res.status(403).json({ success: false, message: 'Forbidden', data: null });
    return;
  }

  if (req.method !== 'GET' && user.isVerified !== true) {
    res.status(403).json({ success: false, message: 'Operator is not verified yet', data: null });
    return;
  }

  next();
}

// Allows only admins (role "admin").
export async function verifyAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  const user = await findDbUser(req);

  if (!user || user.isBlocked || (user.role ?? '').toLowerCase() !== 'admin') {
    res.status(403).json({ success: false, message: 'Forbidden', data: null });
    return;
  }

  next();
}
