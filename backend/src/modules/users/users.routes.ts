import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate';
import { requirePermission } from '../../middlewares/authorize';
import { validate } from '../../middlewares/validate';
import {
  createUserSchema,
  updateUserSchema,
  userIdParamSchema,
  usersController,
} from './users.controller';

export const usersRouter = Router();

usersRouter.use(authenticate);

usersRouter.get('/assignable', requirePermission('case:assign'), usersController.listAssignable);
usersRouter.get('/', requirePermission('admin:users'), usersController.list);
usersRouter.post(
  '/',
  requirePermission('admin:users'),
  validate({ body: createUserSchema }),
  usersController.create,
);
usersRouter.patch(
  '/:id',
  requirePermission('admin:users'),
  validate({ params: userIdParamSchema, body: updateUserSchema }),
  usersController.update,
);
