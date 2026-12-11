import { prisma } from '../../config/prisma';

export const usersRepository = {
  async findAllByInstitution(institutionId: string) {
    return prisma.user.findMany({
      where: { institutionId },
      orderBy: { fullName: 'asc' },
      select: {
        id: true,
        email: true,
        fullName: true,
        isActive: true,
        createdAt: true,
        role: {
          select: { id: true, code: true, name: true },
        },
      },
    });
  },

  async findAssignableStaff(institutionId: string) {
    return prisma.user.findMany({
      where: {
        institutionId,
        isActive: true,
        role: {
          code: { in: ['DECE', 'DOCENTE_AUTORIZADO', 'AUTORIDAD'] },
        },
      },
      orderBy: { fullName: 'asc' },
      select: {
        id: true,
        fullName: true,
        role: { select: { code: true, name: true } },
      },
    });
  },

  async findByEmail(email: string) {
    return prisma.user.findUnique({ where: { email } });
  },

  async findByIdInInstitution(id: string, institutionId: string) {
    return prisma.user.findFirst({
      where: { id, institutionId },
      select: {
        id: true,
        email: true,
        fullName: true,
        isActive: true,
        roleId: true,
      },
    });
  },

  async findRoleById(roleId: string) {
    return prisma.role.findUnique({ where: { id: roleId } });
  },

  async create(data: {
    institutionId: string;
    roleId: string;
    email: string;
    fullName: string;
    passwordHash: string;
  }) {
    return prisma.user.create({
      data,
      select: {
        id: true,
        email: true,
        fullName: true,
        isActive: true,
        createdAt: true,
        role: { select: { id: true, code: true, name: true } },
      },
    });
  },

  async update(
    id: string,
    data: { fullName?: string; roleId?: string; isActive?: boolean; passwordHash?: string },
  ) {
    return prisma.user.update({
      where: { id },
      data,
      select: {
        id: true,
        email: true,
        fullName: true,
        isActive: true,
        role: { select: { id: true, code: true, name: true } },
      },
    });
  },

  async revokeAllSessions(userId: string) {
    return prisma.session.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  },
};
