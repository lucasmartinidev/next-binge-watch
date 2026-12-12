import { Router, type Request, type Response } from 'express';
import type { FriendCircleService } from '../services/friendCircleService';
import { requireAuth } from './authMiddleware';

function readBodyArray(body: unknown, key: string): unknown {
  if (body !== null && typeof body === 'object' && key in body) return (body as Record<string, unknown>)[key];
  return undefined;
}

export function createFriendCircleRouter(service: FriendCircleService): Router {
  const router = Router();
  router.get('/circles', requireAuth, async (req: Request, res: Response) => {
    res.json({ circles: await service.listCircles(req.auth!.user.id) });
  });
  router.post('/circles', requireAuth, async (req: Request, res: Response) => {
    res.status(201).json({ circle: await service.createCircle(req.auth!.user.id, req.body) });
  });
  router.patch('/circles/:circleId', requireAuth, async (req: Request, res: Response) => {
    res.json({ circle: await service.updateCircle(req.auth!.user.id, String(req.params.circleId ?? ''), req.body) });
  });
  router.delete('/circles/:circleId', requireAuth, async (req: Request, res: Response) => {
    await service.deleteCircle(req.auth!.user.id, String(req.params.circleId ?? ''));
    res.status(204).send();
  });
  router.put('/circles/:circleId/members', requireAuth, async (req: Request, res: Response) => {
    const circle = await service.setCircleMembers(req.auth!.user.id, String(req.params.circleId ?? ''), readBodyArray(req.body, 'friendUserIds'));
    res.json({ circle });
  });
  router.put('/friends/:friendUserId/circles', requireAuth, async (req: Request, res: Response) => {
    const circles = await service.setFriendCircles(req.auth!.user.id, String(req.params.friendUserId ?? ''), readBodyArray(req.body, 'circleIds'));
    res.json({ circles });
  });
  return router;
}
