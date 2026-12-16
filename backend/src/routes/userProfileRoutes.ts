import { Router, type Request, type Response } from 'express';
import type { UserProfileService } from '../services/userProfileService';
import type { UpdateUserProfileInput } from '../types/userProfile';
import { requireAuth } from './authMiddleware';

export function createUserProfileRouter(profileService: UserProfileService): Router {
  const router = Router();
  router.get('/profile', requireAuth, async (req: Request, res: Response) => {
    const profile = await profileService.getOwnProfile(req.auth!.user.id);
    res.json({ profile });
  });
  router.patch('/profile', requireAuth, async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as UpdateUserProfileInput;
    const profile = await profileService.updateOwnProfile(req.auth!.user.id, body);
    res.json({ profile });
  });
  router.get('/profiles/:username', requireAuth, async (req: Request, res: Response) => {
    const profile = await profileService.getProfileByUsername({
      viewerUserId: req.auth!.user.id,
      username: String(req.params.username ?? ''),
    });
    res.json({ profile });
  });
  return router;
}
