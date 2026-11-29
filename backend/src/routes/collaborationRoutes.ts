import { Router, type Request, type Response } from 'express';
import {
  parseSuggestLimit,
  parseSuggestQuery,
  validateCollaborationPersonIds,
} from '../services/collaborationValidation';
import type { CollaborationService } from '../services/collaborationService';
import { requireAuth } from './authMiddleware';
import { extractRequestLocale } from './errorMiddleware';

export function createCollaborationRouter(collaborationService: CollaborationService): Router {
  const router = Router();
  router.get('/collaborations/people', requireAuth, async (req: Request, res: Response) => {
    const query = parseSuggestQuery(req.query.q);
    const limit = parseSuggestLimit(req.query.limit);
    res.json(await collaborationService.suggestPeople({ query, limit, userId: req.auth!.user.id }));
  });
  router.post('/collaborations/search', requireAuth, async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as { personIds?: unknown };
    const personIds = validateCollaborationPersonIds(body.personIds);
    const locale = extractRequestLocale(req);
    res.json(await collaborationService.findCollaborations({ personIds, locale, userId: req.auth!.user.id }));
  });
  return router;
}
