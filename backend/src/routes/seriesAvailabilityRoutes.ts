import { Router, type Request, type Response } from 'express';
import type { SeriesAvailabilityService } from '../services/seriesAvailabilityService';
import type { AvailabilityViewer } from '../types/seriesAvailability';
import { requireAuth } from './authMiddleware';
import { parsePositiveIntParam } from './routeParams';

const HTTP_CREATED = 201;
const HTTP_NO_CONTENT = 204;

function toActor(req: Request): AvailabilityViewer {
  return { id: req.auth!.user.id, role: req.auth!.user.role };
}

function parseUpdateCommand(req: Request) {
  const body = (req.body ?? {}) as Record<string, unknown>;
  return {
    seriesId: parsePositiveIntParam(req.params.seriesId),
    entryId: req.params.entryId,
    actor: toActor(req),
    streamingServiceId: body.streamingServiceId,
    countryCode: body.countryCode,
    availableFrom: body.availableFrom,
    availableTo: body.availableTo,
    dubbedLanguages: body.dubbedLanguages,
    subtitleLanguages: body.subtitleLanguages,
    subtitledOnly: body.subtitledOnly,
  };
}

export function createSeriesAvailabilityRouter(service: SeriesAvailabilityService): Router {
  const router = Router();
  const basePath = '/series/:seriesId/streaming-availability';
  router.get(basePath, async (req: Request, res: Response) => {
    const seriesId = parsePositiveIntParam(req.params.seriesId);
    const viewer = req.auth ? { id: req.auth.user.id, role: req.auth.user.role } : undefined;
    res.json({ entries: await service.listForSeries({ seriesId, viewer, countryCode: req.query.country }) });
  });
  router.post(basePath, requireAuth, async (req: Request, res: Response) => {
    const seriesId = parsePositiveIntParam(req.params.seriesId);
    const entry = await service.create({ seriesId, actor: toActor(req), payload: req.body });
    res.status(HTTP_CREATED).json({ entry });
  });
  router.patch(`${basePath}/:entryId`, requireAuth, async (req: Request, res: Response) => {
    const entry = await service.update(parseUpdateCommand(req));
    res.json({ entry });
  });
  router.delete(`${basePath}/:entryId`, requireAuth, async (req: Request, res: Response) => {
    const seriesId = parsePositiveIntParam(req.params.seriesId);
    await service.delete({ seriesId, entryId: req.params.entryId, actor: toActor(req) });
    res.status(HTTP_NO_CONTENT).send();
  });
  return router;
}
