import { prisma } from '../../config/prisma';

export const categoriesRepository = {
  async findPublicActiveByInstitutionCode(institutionCode: string) {
    return prisma.complaintCategory.findMany({
      where: {
        isActive: true,
        institution: { code: institutionCode, isActive: true },
      },
      orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
      select: {
        id: true,
        name: true,
        description: true,
        displayOrder: true,
      },
    });
  },

  async findAllByInstitution(institutionId: string) {
    return prisma.complaintCategory.findMany({
      where: { institutionId },
      orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
    });
  },

  async findByIdInInstitution(id: string, institutionId: string) {
    return prisma.complaintCategory.findFirst({
      where: { id, institutionId },
    });
  },

  async create(data: {
    institutionId: string;
    name: string;
    description?: string | null;
    displayOrder: number;
  }) {
    return prisma.complaintCategory.create({ data });
  },

  async update(
    id: string,
    data: { name?: string; description?: string | null; isActive?: boolean; displayOrder?: number },
  ) {
    return prisma.complaintCategory.update({ where: { id }, data });
  },
};
