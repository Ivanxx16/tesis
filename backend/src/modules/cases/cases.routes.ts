import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate';
import { requirePermission } from '../../middlewares/authorize';
import { validate } from '../../middlewares/validate';
import {
  addActionSchema,
  addReferralSchema,
  assignCaseSchema,
  caseIdParamSchema,
  casesController,
  changeStatusSchema,
  classifyCaseSchema,
  listCasesQuerySchema,
  recusalSchema,
  sendStaffMessageSchema,
} from './cases.controller';

export const casesRouter = Router();

casesRouter.use(authenticate);

casesRouter.get(
  '/',
  requirePermission('case:read'),
  validate({ query: listCasesQuerySchema }),
  casesController.list,
);

casesRouter.get(
  '/:id',
  requirePermission('case:read'),
  validate({ params: caseIdParamSchema }),
  casesController.detail,
);

casesRouter.patch(
  '/:id/classification',
  requirePermission('case:manage'),
  validate({ params: caseIdParamSchema, body: classifyCaseSchema }),
  casesController.classify,
);

casesRouter.patch(
  '/:id/status',
  requirePermission('case:manage'),
  validate({ params: caseIdParamSchema, body: changeStatusSchema }),
  casesController.changeStatus,
);

casesRouter.post(
  '/:id/assignments',
  requirePermission('case:assign'),
  validate({ params: caseIdParamSchema, body: assignCaseSchema }),
  casesController.assign,
);

casesRouter.post(
  '/:id/recusals',
  requirePermission('case:recuse'),
  validate({ params: caseIdParamSchema, body: recusalSchema }),
  casesController.recuse,
);

casesRouter.post(
  '/:id/actions',
  requirePermission('case:manage'),
  validate({ params: caseIdParamSchema, body: addActionSchema }),
  casesController.addAction,
);

casesRouter.post(
  '/:id/referrals',
  requirePermission('case:refer'),
  validate({ params: caseIdParamSchema, body: addReferralSchema }),
  casesController.addReferral,
);

casesRouter.post(
  '/:id/messages',
  requirePermission('case:message'),
  validate({ params: caseIdParamSchema, body: sendStaffMessageSchema }),
  casesController.sendMessage,
);
