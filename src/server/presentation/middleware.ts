import type { NextFunction, Request, Response } from 'express';
import type { UserDTO, UserRole } from '../../shared/types/domain';
import {
  AppError,
  ForbiddenError,
  UnauthorizedError,
} from '../domain/errors/AppError';
import type { ITokenService } from '../domain/interfaces/index';
import type { AuthService } from '../services/AuthService';

declare global {
  namespace Express {
    interface Request {
      user?: UserDTO;
    }
  }
}

export const SESSION_COOKIE_NAME = 'letsdate_session';

export function setPersistentSessionCookie(res: Response, token: string): void {
  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 365 * 24 * 60 * 60 * 1000, // 1 full year persistence
    path: '/',
  });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
}

export function createAuthMiddleware(
  tokenService: ITokenService,
  authService: AuthService
) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      let rawToken: string | undefined;
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        rawToken = authHeader.slice(7).trim();
      } else if (req.cookies && req.cookies[SESSION_COOKIE_NAME]) {
        rawToken = req.cookies[SESSION_COOKIE_NAME];
      }

      if (!rawToken) {
        throw new UnauthorizedError();
      }

      const payload = tokenService.verify(rawToken);
      if (!payload) {
        throw new UnauthorizedError('نشست کاربری منقضی یا نامعتبر است. لطفاً مجدداً وارد شوید.');
      }

      req.user = authService.getCurrentUser(payload.userId);
      next();
    } catch (err) {
      next(err);
    }
  };
}

export function requireRoles(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new UnauthorizedError());
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ForbiddenError('شما سطح دسترسی لازم برای مشاهده این بخش را ندارید.')
      );
    }
    next();
  };
}

export function errorMiddleware(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
    });
    return;
  }

  console.error('[Server Error]:', err);
  res.status(500).json({
    error: 'خطای داخلی سرور رخ داد. لطفاً دوباره تلاش کنید.',
    code: 'INTERNAL_ERROR',
  });
}
