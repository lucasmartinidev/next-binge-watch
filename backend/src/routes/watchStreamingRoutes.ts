import { Router, type Request, type Response } from 'express';
import type { WatchStreamingService } from '../services/watchStreamingService';
import { requireAuth } from './authMiddleware';
import { parsePositiveIntParam } from './routeParams';

const HTTP_CREATED = 201;
const HTTP_NO_CONTENT = 204;

function parseUpdateBody(req: Request) {
  const body = (req.body ?? {}) as Record<string, unknown>;
  return {
    userId: req.auth!.user.id,
    seriesId: parsePositiveIntParam(req.params.seriesId),
    entryId: req.params.entryId,
    streamingServiceId: body.streamingServiceId,
    watchStatus: body.watchStatus,
    startedAt: body.startedAt,
    finishedAt: body.finishedAt,
  };
}

export function createWatchStreamingRouter(service: WatchStreamingService): Router {
  const router = Router();
  router.use('/series/:seriesId/watch-streamings', requireAuth);
  router.get('/series/:seriesId/watch-streamings', async (req: Request, res: Response) => {
    const seriesId = parsePositiveIntParam(req.params.seriesId);
    res.json({ entries: await service.listForSeries(req.auth!.user.id, seriesId) });
  });
  router.post('/series/:seriesId/watch-streamings', async (req: Request, res: Response) => {
    const seriesId = parsePositiveIntParam(req.params.seriesId);
    const entry = await service.create({ userId: req.auth!.user.id, seriesId, payload: req.body });
    res.status(HTTP_CREATED).json({ entry });
  });
  router.patch('/series/:seriesId/watch-streamings/:entryId', async (req: Request, res: Response) => {
    const entry = await service.update(parseUpdateBody(req));
    res.json({ entry });
  });
  router.delete('/series/:seriesId/watch-streamings/:entryId', async (req: Request, res: Response) => {
    const seriesId = parsePositiveIntParam(req.params.seriesId);
    await service.delete({ userId: req.auth!.user.id, seriesId, entryId: req.params.entryId });
    res.status(HTTP_NO_CONTENT).send();
  });
  return router;
}
