import { BadRequestError, NotFoundError } from '../../utils/appError';
import { auditService } from '../audit/audit.service';
import { rolesRepository } from './roles.repository';

export const rolesService = {
  async listRoles() {
    const roles = await rolesRepository.findAllRoles();
    return roles.map((r) => ({
      id: r.id,
      code: r.code,
      name: r.name,
      description: r.description,
      permissions: r.permissions.map((rp) => rp.permission),
    }));
  },

  async listPermissions() {
    return rolesRepository.findAllPermissions();
  },

  async updateRolePermissions(params: {
    roleId: string;
    permissionIds: string[];
    institutionId: string;
    actorUserId: string;
  }) {
    const role = await rolesRepository.findRoleById(params.roleId);
    if (!role) {
      throw new NotFoundError('Rol no encontrado');
    }

    const uniqueIds = Array.from(new Set(params.permissionIds));
    if (uniqueIds.length > 0) {
      const found = await rolesRepository.findPermissionsByIds(uniqueIds);
      if (found.length !== uniqueIds.length) {
        throw new BadRequestError('Uno o más permisos no existen');
      }
    }

    const updated = await rolesRepository.replaceRolePermissions(params.roleId, uniqueIds);

    await auditService.logResourceEvent({
      institutionId: params.institutionId,
      actorType: 'USER',
      actorUserId: params.actorUserId,
      action: 'ADMIN_ROLE_PERMISSIONS_UPDATED',
      resourceType: 'ROLE',
      resourceId: params.roleId,
      outcome: 'SUCCESS',
    });

    return updated;
  },
};
