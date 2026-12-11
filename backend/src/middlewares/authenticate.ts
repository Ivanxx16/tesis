import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { UnauthorizedError } from '../utils/appError';

export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const sessionId = req.cookies?.[env.SESSION_COOKIE_NAME] as string | undefined;
    if (!sessionId) {
      throw new UnauthorizedError('Sesión requerida');
    }

    const session = await prisma.session.findUnique({
      where: { id: sessionId },
      include: {
        user: {
          include: {
            role: {
              include: {
                permissions: {
                  include: { permission: true },
                },
              },
            },
          },
        },
      },
    });

    if (!session || session.revokedAt) {
      throw new UnauthorizedError('Sesión inválida o revocada');
    }

    const now = Date.now();
    if (session.expiresAt.getTime() <= now) {
      throw new UnauthorizedError('Sesión expirada');
    }

    const idleLimitMs = env.SESSION_IDLE_MINUTES * 60 * 1000;
    if (now - session.lastActivityAt.getTime() > idleLimitMs) {
      await prisma.session.update({
        where: { id: session.id },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedError('Sesión expirada por inactividad');
    }

    if (!session.user.isActive) {
      throw new UnauthorizedError('Cuenta institucional desactivada');
    }

    // Actualizar última actividad si han pasado más de 60 segundos
    if (now - session.lastActivityAt.getTime() > 60_000) {
      await prisma.session.update({
        where: { id: session.id },
        data: { lastActivityAt: new Date() },
      });
    }

    req.authUser = {
      sessionId: session.id,
      userId: session.user.id,
      institutionId: session.user.institutionId,
      email: session.user.email,
      fullName: session.user.fullName,
      roleCode: session.user.role.code,
      roleName: session.user.role.name,
      permissions: session.user.role.permissions.map((rp) => rp.permission.code),
    };

    next();
  } catch (err) {
    next(err);
  }
}
