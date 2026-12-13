import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export interface AuthRequest extends Request {
  userId?: number;
}

let warnedMissingSecret = false;

export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();
  if (secret && secret !== 'replace-with-a-long-random-secret') {
    return secret;
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must be configured in production');
  }

  if (!warnedMissingSecret) {
    warnedMissingSecret = true;
    console.warn('Using development fallback JWT secret. Set JWT_SECRET in server/.env before production deployment.');
  }
  return 'manzil-dev-jwt-secret-change-in-prod';
}

export function verifyToken(req: AuthRequest, res: Response, next: NextFunction) {
  const cookieToken = req.cookies?.token;
  const authHeader = req.headers.authorization;
  const bearerToken =
    authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;

  const token =
    cookieToken ||
    (bearerToken && bearerToken !== 'null' && bearerToken !== 'undefined' ? bearerToken : undefined);

  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    const payload = jwt.verify(token, getJwtSecret()) as { userId?: unknown };
    if (typeof payload?.userId !== 'number') {
      return res.status(401).json({ error: 'Invalid token payload' });
    }
    req.userId = payload.userId;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}
