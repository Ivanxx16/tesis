import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate';
import { requirePermission } from '../../middlewares/authorize';
import { validate } from '../../middlewares/validate';
import {
  roleIdParamSchema,
  rolesController,
  updateRolePermissionsSchema,
} from './roles.controller';

export const rolesRouter = Router();

rolesRouter.use(authenticate);

rolesRouter.get('/', requirePermission('admin:roles'), rolesController.listRoles);
rolesRouter.get('/permissions', requirePermission('admin:roles'), rolesController.listPermissions);
rolesRouter.put(
  '/:id/permissions',
  requirePermission('admin:roles'),
  validate({ params: roleIdParamSchema, body: updateRolePermissionsSchema }),
  rolesController.updatePermissions,
);
