import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { ZodError } from 'zod';
import { env } from '../config/env';
import { AppError } from '../utils/appError';

export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({
    ok: false,
    code: 'NOT_FOUND',
    error: 'Recurso no encontrado',
  });
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      ok: false,
      code: err.code,
      error: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      ok: false,
      code: 'VALIDATION_ERROR',
      error: 'Datos de entrada inválidos',
      details: err.flatten().fieldErrors,
    });
    return;
  }

  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'El archivo excede el tamaño máximo permitido'
        : 'Error al procesar el archivo adjunto';
    res.status(400).json({
      ok: false,
      code: 'FILE_UPLOAD_ERROR',
      error: message,
    });
    return;
  }

  if (env.NODE_ENV !== 'test') {
    const safeMessage = err instanceof Error ? err.message : 'Error inesperado';
    console.error('[InternalError]', safeMessage);
  }

  res.status(500).json({
    ok: false,
    code: 'INTERNAL_SERVER_ERROR',
    error: 'Error interno del servidor',
  });
}
