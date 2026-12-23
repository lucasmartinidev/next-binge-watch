import { Router, type Request, type Response } from 'express';
import type { SeriesShareContextService } from '../services/seriesShareContextService';
import type { SeriesShareService } from '../services/seriesShareService';
import { requireAuth } from './authMiddleware';
import { extractRequestLocale } from './errorMiddleware';
import { parsePositiveIntParam } from './routeParams';

const HTTP_CREATED = 201;
const HTTP_NO_CONTENT = 204;

export function createSeriesShareRouter(
  service: SeriesShareService,
  contextService?: SeriesShareContextService,
): Router {
  const router = Router();
  router.get('/series-shares/summary', requireAuth, async (req: Request, res: Response) => {
    res.json(await service.getSummary(req.auth!.user.id));
  });
  router.get('/series-shares/inbox', requireAuth, async (req: Request, res: Response) => {
    res.json(await service.listInbox(req.auth!.user.id));
  });
  if (contextService) {
    router.get('/series-shares/series/:seriesId', requireAuth, async (req: Request, res: Response) => {
      res.json(await contextService.getSeriesTracking(req.auth!.user.id, parsePositiveIntParam(req.params.seriesId)));
    });
    router.get('/series-shares/series/:seriesId/candidates', requireAuth, async (req: Request, res: Response) => {
      res.json(await contextService.getSeriesCandidates(req.auth!.user.id, parsePositiveIntParam(req.params.seriesId)));
    });
  }
  router.post('/series-shares', requireAuth, async (req: Request, res: Response) => {
    res.status(HTTP_CREATED).json(await service.shareSeries(req.auth!.user.id, req.body, extractRequestLocale(req)));
  });
  router.post('/series-shares/read-all', requireAuth, async (req: Request, res: Response) => {
    res.json(await service.markAllAsRead(req.auth!.user.id));
  });
  router.post('/series-shares/:shareId/read', requireAuth, async (req: Request, res: Response) => {
    await service.markAsRead(req.auth!.user.id, req.params.shareId ?? '');
    res.status(HTTP_NO_CONTENT).send();
  });
  router.delete('/series-shares/:shareId', requireAuth, async (req: Request, res: Response) => {
    await service.dismissShare(req.auth!.user.id, req.params.shareId ?? '');
    res.status(HTTP_NO_CONTENT).send();
  });
  return router;
}
