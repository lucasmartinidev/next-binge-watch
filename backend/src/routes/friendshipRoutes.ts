import { Router, type Request, type Response } from 'express';
import type { FriendshipService } from '../services/friendshipService';
import { requireAuth } from './authMiddleware';

function mountFriendAndLookupRoutes(router: Router, service: FriendshipService): void {
  router.get('/friendships/summary', requireAuth, async (req: Request, res: Response) => {
    res.json(await service.getSummary(req.auth!.user.id));
  });
  router.get('/friendships/lookup', requireAuth, async (req: Request, res: Response) => {
    const user = await service.lookupByUsername(req.auth!.user.id, typeof req.query.username === 'string' ? req.query.username : '');
    res.json({ user });
  });
  router.get('/friends', requireAuth, async (req: Request, res: Response) => {
    res.json({ friends: await service.listFriends(req.auth!.user.id) });
  });
  router.delete('/friends/:userId', requireAuth, async (req: Request, res: Response) => {
    await service.unfriend(req.auth!.user.id, String(req.params.userId ?? ''));
    res.status(204).send();
  });
}

function mountRequestRoutes(router: Router, service: FriendshipService): void {
  router.get('/friend-requests', requireAuth, async (req: Request, res: Response) => {
    res.json(await service.listRequests(req.auth!.user.id));
  });
  router.post('/friend-requests', requireAuth, async (req: Request, res: Response) => {
    const request = await service.sendRequest(req.auth!.user.id, req.body);
    res.status(201).json({ request });
  });
  router.post('/friend-requests/:requestId/accept', requireAuth, async (req: Request, res: Response) => {
    await service.acceptRequest(req.auth!.user.id, String(req.params.requestId ?? ''));
    res.json({ status: 'accepted' });
  });
  router.post('/friend-requests/:requestId/decline', requireAuth, async (req: Request, res: Response) => {
    await service.declineRequest(req.auth!.user.id, String(req.params.requestId ?? ''));
    res.json({ status: 'declined' });
  });
  router.delete('/friend-requests/:requestId', requireAuth, async (req: Request, res: Response) => {
    await service.cancelRequest(req.auth!.user.id, String(req.params.requestId ?? ''));
    res.status(204).send();
  });
}

function mountBlockRoutes(router: Router, service: FriendshipService): void {
  router.get('/blocks', requireAuth, async (req: Request, res: Response) => {
    res.json({ blocks: await service.listBlocked(req.auth!.user.id) });
  });
  router.post('/blocks', requireAuth, async (req: Request, res: Response) => {
    const body = req.body !== null && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const block = await service.blockUser(req.auth!.user.id, typeof body.targetUserId === 'string' ? body.targetUserId : '');
    res.status(201).json({ block });
  });
  router.delete('/blocks/:userId', requireAuth, async (req: Request, res: Response) => {
    await service.unblockUser(req.auth!.user.id, String(req.params.userId ?? ''));
    res.status(204).send();
  });
}

export function createFriendshipRouter(service: FriendshipService): Router {
  const router = Router();
  mountFriendAndLookupRoutes(router, service);
  mountRequestRoutes(router, service);
  mountBlockRoutes(router, service);
  return router;
}
