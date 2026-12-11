import { Router } from 'express';
import { auditRouter } from '../modules/audit/audit.routes';
import { authRouter } from '../modules/auth/auth.routes';
import { casesRouter } from '../modules/cases/cases.routes';
import { categoriesRouter } from '../modules/categories/categories.routes';
import { evidencesRouter } from '../modules/evidences/evidences.routes';
import { publicReportsRouter } from '../modules/public-reports/publicReports.routes';
import { rolesRouter } from '../modules/roles/roles.routes';
import { trackingRouter } from '../modules/tracking/tracking.routes';
import { usersRouter } from '../modules/users/users.routes';
import { healthRouter } from './health.routes';

export const apiRouter = Router();

apiRouter.use(healthRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/users', usersRouter);
apiRouter.use('/roles', rolesRouter);
apiRouter.use('/categories', categoriesRouter);
apiRouter.use('/public/complaints', publicReportsRouter);
apiRouter.use('/public/tracking', trackingRouter);
apiRouter.use('/cases', casesRouter);
apiRouter.use('/evidences', evidencesRouter);
apiRouter.use('/audit', auditRouter);
