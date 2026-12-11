import type { Request, Response } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../../utils/asyncHandler';
import { trackingService } from './tracking.service';

export const trackingLookupSchema = z
  .object({
    trackingCode: z.string().trim().min(6).max(32),
    privateCredential: z.string().trim().min(6).max(64),
  })
  .strict();

export const trackingMessageSchema = z
  .object({
    trackingCode: z.string().trim().min(6).max(32),
    privateCredential: z.string().trim().min(6).max(64),
    content: z.string().trim().min(2).max(2000),
  })
  .strict();

export const trackingController = {
  lookup: asyncHandler(async (req: Request, res: Response) => {
    const { trackingCode, privateCredential } = req.body as z.infer<typeof trackingLookupSchema>;
    const data = await trackingService.getStatus(trackingCode, privateCredential);
    res.json({ ok: true, data });
  }),

  sendMessage: asyncHandler(async (req: Request, res: Response) => {
    const { trackingCode, privateCredential, content } = req.body as z.infer<
      typeof trackingMessageSchema
    >;
    const data = await trackingService.sendMessage(trackingCode, privateCredential, content);
    res.status(201).json({ ok: true, data });
  }),
};
