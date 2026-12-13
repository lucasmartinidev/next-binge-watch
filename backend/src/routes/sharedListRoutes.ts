import { Router, type Request, type Response } from 'express';
import { resolveLocale } from '../i18n/messages';
import type { SharedListService } from '../services/sharedListService';
import { requireAuth } from './authMiddleware';

function readLocale(req: Request) {
  return resolveLocale(typeof req.query.lang === 'string' ? req.query.lang : req.headers['accept-language']);
}

export function createSharedListRouter(service: SharedListService): Router {
  const router = Router();
  router.get('/lists/:listId/sharing', requireAuth, async (req: Request, res: Response) => {
    res.json({ sharing: await service.getListSharing(req.auth!.user.id, String(req.params.listId ?? '')) });
  });
  router.put('/lists/:listId/sharing', requireAuth, async (req: Request, res: Response) => {
    res.json({ sharing: await service.updateListSharing(req.auth!.user.id, String(req.params.listId ?? ''), req.body) });
  });
  router.get('/profiles/:username/lists', requireAuth, async (req: Request, res: Response) => {
    const lists = await service.listProfileVisibleLists({
      viewerUserId: req.auth!.user.id,
      username: String(req.params.username ?? ''),
      locale: readLocale(req),
    });
    res.json({ lists });
  });
  router.get('/profiles/:username/lists/:listId', requireAuth, async (req: Request, res: Response) => {
    res.json(await service.getSharedListDetail({
      viewerUserId: req.auth!.user.id,
      username: String(req.params.username ?? ''),
      listId: String(req.params.listId ?? ''),
      locale: readLocale(req),
    }));
  });
  router.get('/shared/lists', requireAuth, async (req: Request, res: Response) => {
    res.json({ lists: await service.listSharedWithMe(req.auth!.user.id, readLocale(req)) });
  });
  router.delete('/shared/lists/:listId', requireAuth, async (req: Request, res: Response) => {
    await service.leaveSharedList(req.auth!.user.id, String(req.params.listId ?? ''));
    res.status(204).send();
  });
  return router;
}
