import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';

export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({
    ok: false,
    error: 'Recurso no encontrado',
  });
}

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  const statusCode = 500;
  const message =
    env.NODE_ENV === 'production'
      ? 'Error interno del servidor'
      : err.message || 'Error interno del servidor';

  if (env.NODE_ENV !== 'test') {
    console.error('[Error]', err.message);
  }

  res.status(statusCode).json({
    ok: false,
    error: message,
  });
}
