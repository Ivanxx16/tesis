import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate';
import { authLimiter } from '../../middlewares/rateLimiter';
import { validate } from '../../middlewares/validate';
import { authController, changePasswordSchema, loginSchema } from './auth.controller';

export const authRouter = Router();

authRouter.post('/login', authLimiter, validate({ body: loginSchema }), authController.login);
authRouter.post('/logout', authenticate, authController.logout);
authRouter.get('/me', authenticate, authController.me);
authRouter.post(
  '/change-password',
  authenticate,
  validate({ body: changePasswordSchema }),
  authController.changePassword,
);
