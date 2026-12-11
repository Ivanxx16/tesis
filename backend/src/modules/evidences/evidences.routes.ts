import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate';
import { requirePermission } from '../../middlewares/authorize';
import { validate } from '../../middlewares/validate';
import { evidenceIdParamSchema, evidencesController } from './evidences.controller';

export const evidencesRouter = Router();

evidencesRouter.use(authenticate);

evidencesRouter.get(
  '/:id/download',
  requirePermission('evidence:read'),
  validate({ params: evidenceIdParamSchema }),
  evidencesController.download,
);
