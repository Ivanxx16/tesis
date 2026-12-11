import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate';
import { requirePermission } from '../../middlewares/authorize';
import { validate } from '../../middlewares/validate';
import {
  categoriesController,
  categoryIdParamSchema,
  createCategorySchema,
  updateCategorySchema,
} from './categories.controller';

export const categoriesRouter = Router();

categoriesRouter.get('/public', categoriesController.listPublic);

categoriesRouter.get(
  '/',
  authenticate,
  requirePermission('admin:categories'),
  categoriesController.listAdmin,
);

categoriesRouter.post(
  '/',
  authenticate,
  requirePermission('admin:categories'),
  validate({ body: createCategorySchema }),
  categoriesController.create,
);

categoriesRouter.patch(
  '/:id',
  authenticate,
  requirePermission('admin:categories'),
  validate({ params: categoryIdParamSchema, body: updateCategorySchema }),
  categoriesController.update,
);
