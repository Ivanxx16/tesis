import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate';
import { requirePermission } from '../../middlewares/authorize';
import { validate } from '../../middlewares/validate';
import { auditController, listAuditQuerySchema } from './audit.controller';

export const auditRouter = Router();

auditRouter.use(authenticate);

auditRouter.get(
  '/',
  requirePermission('audit:read'),
  validate({ query: listAuditQuerySchema }),
  auditController.list,
);
