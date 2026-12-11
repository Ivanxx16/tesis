import { Router } from 'express';
import { reportSubmitLimiter } from '../../middlewares/rateLimiter';
import { validate } from '../../middlewares/validate';
import {
  publicReportsController,
  submitPublicReportSchema,
  uploadPublicEvidences,
} from './publicReports.controller';

export const publicReportsRouter = Router();

publicReportsRouter.post(
  '/',
  reportSubmitLimiter,
  uploadPublicEvidences.array('evidences', 5),
  validate({ body: submitPublicReportSchema }),
  publicReportsController.submit,
);
