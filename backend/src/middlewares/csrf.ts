import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import { ForbiddenError } from '../utils/appError';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function verifyCsrf(req: Request, _res: Response, next: NextFunction): void {
  if (SAFE_METHODS.has(req.method)) {
    next();
    return;
  }

  // Solo exigir CSRF cuando existe una sesión basada en cookie
  const sessionCookie = req.cookies?.[env.SESSION_COOKIE_NAME] as string | undefined;
  if (!sessionCookie) {
    next();
    return;
  }

  const origin = req.headers.origin;
  if (origin && origin !== env.FRONTEND_ORIGIN) {
    next(new ForbiddenError('Origen de solicitud no permitido'));
    return;
  }

  const csrfCookie = req.cookies?.[env.CSRF_COOKIE_NAME] as string | undefined;
  const csrfHeader = req.headers['x-csrf-token'];

  if (
    !csrfCookie ||
    typeof csrfHeader !== 'string' ||
    csrfCookie.length !== csrfHeader.length ||
    !crypto.timingSafeEqual(Buffer.from(csrfCookie), Buffer.from(csrfHeader))
  ) {
    next(new ForbiddenError('Token CSRF inválido o ausente'));
    return;
  }

  next();
}
