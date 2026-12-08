import { Router, type Request, type Response } from 'express';
import type { StreamingServiceService } from '../services/streamingServiceService';
import { requireAdmin, requireAuth } from './authMiddleware';

const HTTP_CREATED = 201;
const HTTP_NO_CONTENT = 204;

function parseCreateBody(req: Request) {
  const body = (req.body ?? {}) as Record<string, unknown>;
  return {
    actorUserId: req.auth!.user.id,
    name: body.name,
    websiteUrl: body.websiteUrl,
    logoUrl: body.logoUrl,
    countries: body.countries,
  };
}

function parseUpdateBody(req: Request) {
  const body = (req.body ?? {}) as Record<string, unknown>;
  return {
    actorUserId: req.auth!.user.id,
    serviceId: req.params.serviceId,
    name: body.name,
    websiteUrl: body.websiteUrl,
    logoUrl: body.logoUrl,
    countries: body.countries,
    isActive: body.isActive,
  };
}

export function createStreamingServiceRouter(service: StreamingServiceService): Router {
  const router = Router();
  router.get('/streaming-services', async (_req: Request, res: Response) => {
    res.json({ services: await service.listActive() });
  });
  router.use('/admin/streaming-services', requireAuth, requireAdmin);
  router.get('/admin/streaming-services', async (req: Request, res: Response) => {
    const query = typeof req.query.q === 'string' ? req.query.q : undefined;
    res.json({ services: await service.listAdmin({ status: req.query.status, query }) });
  });
  router.post('/admin/streaming-services', async (req: Request, res: Response) => {
    const created = await service.create(parseCreateBody(req));
    res.status(HTTP_CREATED).json({ service: created });
  });
  router.patch('/admin/streaming-services/:serviceId', async (req: Request, res: Response) => {
    const updated = await service.update(parseUpdateBody(req));
    res.json({ service: updated });
  });
  router.delete('/admin/streaming-services/:serviceId', async (req: Request, res: Response) => {
    await service.delete({ actorUserId: req.auth!.user.id, serviceId: req.params.serviceId });
    res.status(HTTP_NO_CONTENT).send();
  });
  return router;
}
