import { Router } from 'express';
import { trackingLimiter } from '../../middlewares/rateLimiter';
import { validate } from '../../middlewares/validate';
import {
  trackingController,
  trackingLookupSchema,
  trackingMessageSchema,
} from './tracking.controller';

export const trackingRouter = Router();

trackingRouter.post(
  '/status',
  trackingLimiter,
  validate({ body: trackingLookupSchema }),
  trackingController.lookup,
);

trackingRouter.post(
  '/messages',
  trackingLimiter,
  validate({ body: trackingMessageSchema }),
  trackingController.sendMessage,
);
