import { Router, type Request, type Response } from 'express';
import type { SubscriptionService } from '../services/subscriptionService';
import { requireAuth } from './authMiddleware';

const HTTP_CREATED = 201;
const HTTP_NO_CONTENT = 204;

function parseCreateBody(req: Request) {
  const body = (req.body ?? {}) as Record<string, unknown>;
  return {
    userId: req.auth!.user.id,
    streamingServiceId: body.streamingServiceId,
    startDate: body.startDate,
    endDate: body.endDate,
    renewalPeriod: body.renewalPeriod,
    price: body.price,
    currency: body.currency,
    notes: body.notes,
  };
}

function parseUpdateBody(req: Request) {
  const body = (req.body ?? {}) as Record<string, unknown>;
  return {
    userId: req.auth!.user.id,
    subscriptionId: req.params.subscriptionId,
    startDate: body.startDate,
    endDate: body.endDate,
    renewalPeriod: body.renewalPeriod,
    price: body.price,
    notes: body.notes,
  };
}

export function createSubscriptionRouter(service: SubscriptionService): Router {
  const router = Router();
  router.use('/subscriptions', requireAuth);
  router.get('/subscriptions', async (req: Request, res: Response) => {
    res.json(await service.listForUser({ userId: req.auth!.user.id, status: req.query.status }));
  });
  router.post('/subscriptions', async (req: Request, res: Response) => {
    const subscription = await service.create(parseCreateBody(req));
    res.status(HTTP_CREATED).json({ subscription });
  });
  router.patch('/subscriptions/:subscriptionId', async (req: Request, res: Response) => {
    const subscription = await service.update(parseUpdateBody(req));
    res.json({ subscription });
  });
  router.patch('/subscriptions/:subscriptionId/inactivate', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const subscription = await service.inactivate({
      userId: req.auth!.user.id,
      subscriptionId: req.params.subscriptionId,
      endDate: body.endDate,
    });
    res.json({ subscription });
  });
  router.delete('/subscriptions/:subscriptionId', async (req: Request, res: Response) => {
    await service.delete({ userId: req.auth!.user.id, subscriptionId: req.params.subscriptionId });
    res.status(HTTP_NO_CONTENT).send();
  });
  return router;
}
