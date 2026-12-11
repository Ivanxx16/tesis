import { NotFoundError } from '../../utils/appError';
import { auditService } from '../audit/audit.service';
import { categoriesRepository } from './categories.repository';

export const categoriesService = {
  async listPublic(institutionCode = 'INST-DEFAULT') {
    return categoriesRepository.findPublicActiveByInstitutionCode(institutionCode);
  },

  async listAdmin(institutionId: string) {
    return categoriesRepository.findAllByInstitution(institutionId);
  },

  async create(params: {
    institutionId: string;
    actorUserId: string;
    name: string;
    description?: string;
    displayOrder: number;
  }) {
    const created = await categoriesRepository.create({
      institutionId: params.institutionId,
      name: params.name.trim(),
      description: params.description?.trim() || null,
      displayOrder: params.displayOrder,
    });

    await auditService.logResourceEvent({
      institutionId: params.institutionId,
      actorType: 'USER',
      actorUserId: params.actorUserId,
      action: 'ADMIN_CATEGORY_CREATED',
      resourceType: 'CATEGORY',
      resourceId: created.id,
      outcome: 'SUCCESS',
    });

    return created;
  },

  async update(params: {
    id: string;
    institutionId: string;
    actorUserId: string;
    name?: string;
    description?: string | null;
    isActive?: boolean;
    displayOrder?: number;
  }) {
    const existing = await categoriesRepository.findByIdInInstitution(
      params.id,
      params.institutionId,
    );
    if (!existing) {
      throw new NotFoundError('Categoría no encontrada');
    }

    const updated = await categoriesRepository.update(params.id, {
      ...(params.name !== undefined ? { name: params.name.trim() } : {}),
      ...(params.description !== undefined
        ? { description: params.description ? params.description.trim() : null }
        : {}),
      ...(params.isActive !== undefined ? { isActive: params.isActive } : {}),
      ...(params.displayOrder !== undefined ? { displayOrder: params.displayOrder } : {}),
    });

    await auditService.logResourceEvent({
      institutionId: params.institutionId,
      actorType: 'USER',
      actorUserId: params.actorUserId,
      action: 'ADMIN_CATEGORY_UPDATED',
      resourceType: 'CATEGORY',
      resourceId: params.id,
      outcome: 'SUCCESS',
    });

    return updated;
  },
};
