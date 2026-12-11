import { ConflictError, NotFoundError } from '../../utils/appError';
import { hashSecret } from '../../utils/crypto';
import { auditService } from '../audit/audit.service';
import { usersRepository } from './users.repository';

export const usersService = {
  async listUsers(institutionId: string) {
    return usersRepository.findAllByInstitution(institutionId);
  },

  async listAssignableStaff(institutionId: string) {
    return usersRepository.findAssignableStaff(institutionId);
  },

  async createUser(params: {
    institutionId: string;
    actorUserId: string;
    email: string;
    fullName: string;
    roleId: string;
    password: string;
  }) {
    const normalizedEmail = params.email.trim().toLowerCase();
    const existing = await usersRepository.findByEmail(normalizedEmail);
    if (existing) {
      throw new ConflictError('Ya existe una cuenta registrada con ese correo');
    }

    const role = await usersRepository.findRoleById(params.roleId);
    if (!role) {
      throw new NotFoundError('Rol no encontrado');
    }

    const passwordHash = await hashSecret(params.password);
    const created = await usersRepository.create({
      institutionId: params.institutionId,
      roleId: params.roleId,
      email: normalizedEmail,
      fullName: params.fullName.trim(),
      passwordHash,
    });

    await auditService.logResourceEvent({
      institutionId: params.institutionId,
      actorType: 'USER',
      actorUserId: params.actorUserId,
      action: 'ADMIN_USER_CREATED',
      resourceType: 'USER',
      resourceId: created.id,
      outcome: 'SUCCESS',
    });

    return created;
  },

  async updateUser(params: {
    userId: string;
    institutionId: string;
    actorUserId: string;
    fullName?: string;
    roleId?: string;
    isActive?: boolean;
    resetPassword?: string;
  }) {
    const target = await usersRepository.findByIdInInstitution(params.userId, params.institutionId);
    if (!target) {
      throw new NotFoundError('Usuario no encontrado');
    }

    if (params.roleId) {
      const role = await usersRepository.findRoleById(params.roleId);
      if (!role) {
        throw new NotFoundError('Rol no encontrado');
      }
    }

    const passwordHash = params.resetPassword
      ? await hashSecret(params.resetPassword)
      : undefined;

    const updated = await usersRepository.update(params.userId, {
      ...(params.fullName !== undefined ? { fullName: params.fullName.trim() } : {}),
      ...(params.roleId !== undefined ? { roleId: params.roleId } : {}),
      ...(params.isActive !== undefined ? { isActive: params.isActive } : {}),
      ...(passwordHash !== undefined ? { passwordHash } : {}),
    });

    // Revocar sesiones si se desactiva, cambia de rol o se restablece contraseña
    if (params.isActive === false || params.roleId !== undefined || passwordHash !== undefined) {
      await usersRepository.revokeAllSessions(params.userId);
    }

    await auditService.logResourceEvent({
      institutionId: params.institutionId,
      actorType: 'USER',
      actorUserId: params.actorUserId,
      action: 'ADMIN_USER_UPDATED',
      resourceType: 'USER',
      resourceId: params.userId,
      outcome: 'SUCCESS',
    });

    return updated;
  },
};
