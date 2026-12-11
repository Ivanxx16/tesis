import { env } from '../../config/env';
import { UnauthorizedError } from '../../utils/appError';
import { generateOpaqueToken, hashSecret, verifySecret } from '../../utils/crypto';
import { auditService } from '../audit/audit.service';
import { authRepository } from './auth.repository';

export const authService = {
  async login(email: string, password: string) {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await authRepository.findUserByEmail(normalizedEmail);

    if (!user || !user.isActive) {
      await auditService.logAuthFailure(user?.institutionId ?? null, user?.id ?? null);
      throw new UnauthorizedError('Credenciales inválidas');
    }

    const valid = await verifySecret(user.passwordHash, password);
    if (!valid) {
      await auditService.logAuthFailure(user.institutionId, user.id);
      throw new UnauthorizedError('Credenciales inválidas');
    }

    const sessionId = generateOpaqueToken(32);
    const csrfToken = generateOpaqueToken(24);
    const expiresAt = new Date(Date.now() + env.SESSION_TTL_HOURS * 60 * 60 * 1000);

    await authRepository.createSession({
      id: sessionId,
      userId: user.id,
      expiresAt,
    });

    await auditService.logAuthSuccess(user.institutionId, user.id);

    return {
      sessionId,
      csrfToken,
      expiresAt,
      user: {
        id: user.id,
        institutionId: user.institutionId,
        email: user.email,
        fullName: user.fullName,
        roleCode: user.role.code,
        roleName: user.role.name,
        permissions: user.role.permissions.map((rp) => rp.permission.code),
      },
    };
  },

  async logout(sessionId: string, institutionId: string, userId: string) {
    await authRepository.revokeSession(sessionId);
    await auditService.logResourceEvent({
      institutionId,
      actorType: 'USER',
      actorUserId: userId,
      action: 'AUTH_LOGOUT',
      resourceType: 'SESSION',
      outcome: 'SUCCESS',
    });
  },

  async changePassword(params: {
    userId: string;
    institutionId: string;
    sessionId: string;
    currentPassword: string;
    newPassword: string;
  }) {
    const user = await authRepository.findUserById(params.userId);
    if (!user || !user.isActive) {
      throw new UnauthorizedError('Usuario no disponible');
    }

    const valid = await verifySecret(user.passwordHash, params.currentPassword);
    if (!valid) {
      throw new UnauthorizedError('La contraseña actual es incorrecta');
    }

    const newHash = await hashSecret(params.newPassword);
    await authRepository.updateUserPassword(params.userId, newHash);
    await authRepository.revokeAllUserSessionsExcept(params.userId, params.sessionId);

    await auditService.logResourceEvent({
      institutionId: params.institutionId,
      actorType: 'USER',
      actorUserId: params.userId,
      action: 'AUTH_PASSWORD_CHANGED',
      resourceType: 'USER',
      resourceId: params.userId,
      outcome: 'SUCCESS',
    });
  },
};
