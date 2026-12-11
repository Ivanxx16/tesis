import { prisma } from '../../config/prisma';

export const rolesRepository = {
  async findAllRoles() {
    return prisma.role.findMany({
      orderBy: { code: 'asc' },
      include: {
        permissions: {
          include: {
            permission: {
              select: { id: true, code: true, description: true },
            },
          },
        },
      },
    });
  },

  async findAllPermissions() {
    return prisma.permission.findMany({
      orderBy: { code: 'asc' },
      select: { id: true, code: true, description: true },
    });
  },

  async findRoleById(roleId: string) {
    return prisma.role.findUnique({ where: { id: roleId } });
  },

  async findPermissionsByIds(permissionIds: string[]) {
    return prisma.permission.findMany({
      where: { id: { in: permissionIds } },
      select: { id: true },
    });
  },

  async replaceRolePermissions(roleId: string, permissionIds: string[]) {
    await prisma.$transaction(async (tx) => {
      await tx.rolePermission.deleteMany({ where: { roleId } });
      if (permissionIds.length > 0) {
        await tx.rolePermission.createMany({
          data: permissionIds.map((permissionId) => ({ roleId, permissionId })),
        });
      }
    });

    return prisma.role.findUnique({
      where: { id: roleId },
      include: {
        permissions: {
          include: {
            permission: { select: { id: true, code: true, description: true } },
          },
        },
      },
    });
  },
};
