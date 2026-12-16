import { randomUUID } from 'node:crypto';
import { logger } from '../config/logger';
import type { FriendCircleStore } from '../data/friendCircleRepository';
import { toFriendCircleSummary } from '../data/friendCircleRowMapper';
import type { FriendshipStore } from '../data/friendshipRepository';
import { AppError } from '../types/error';
import type { FriendCircleSummary } from '../types/friendCircle';
import {
  validateCircleId, validateCreateCircleInput, validateUpdateCircleInput, validateUuidArray,
} from './friendCircleValidation';
import { validateUserId } from './friendshipValidation';

export class FriendCircleService {
  constructor(private readonly deps: { store: FriendCircleStore; friendshipStore: Pick<FriendshipStore, 'listFriends'> }) {}

  async listCircles(ownerUserId: string): Promise<FriendCircleSummary[]> {
    return (await this.deps.store.listByOwner(ownerUserId)).map(toFriendCircleSummary);
  }

  async createCircle(ownerUserId: string, body: unknown): Promise<FriendCircleSummary> {
    const input = validateCreateCircleInput(body);
    if (await this.deps.store.findByLowerName(ownerUserId, input.name.toLowerCase())) {
      throw new AppError('CONFLICT', 'circles.nameTaken');
    }
    try {
      const created = await this.deps.store.create({ id: randomUUID(), userId: ownerUserId, ...input });
      logger.info('Friend circle created', { ownerUserId, circleId: created.id });
      return toFriendCircleSummary(created);
    } catch (error: unknown) {
      if ((error as { code?: string })?.code === '23505') throw new AppError('CONFLICT', 'circles.nameTaken');
      throw error;
    }
  }

  async updateCircle(ownerUserId: string, rawCircleId: string, body: unknown): Promise<FriendCircleSummary> {
    const circleId = validateCircleId(rawCircleId);
    const patch = validateUpdateCircleInput(body);
    if (patch.name && await this.deps.store.findByLowerName(ownerUserId, patch.name.toLowerCase(), circleId)) {
      throw new AppError('CONFLICT', 'circles.nameTaken');
    }
    try {
      const updated = await this.deps.store.update(ownerUserId, circleId, patch);
      if (!updated) throw new AppError('NOT_FOUND', 'circles.notFound');
      logger.info('Friend circle updated', { ownerUserId, circleId });
      return toFriendCircleSummary(updated);
    } catch (error: unknown) {
      if ((error as { code?: string })?.code === '23505') throw new AppError('CONFLICT', 'circles.nameTaken');
      throw error;
    }
  }

  async deleteCircle(ownerUserId: string, rawCircleId: string): Promise<void> {
    const circleId = validateCircleId(rawCircleId);
    if (!(await this.deps.store.delete(ownerUserId, circleId))) throw new AppError('NOT_FOUND', 'circles.notFound');
    logger.info('Friend circle deleted', { ownerUserId, circleId });
  }

  async setCircleMembers(ownerUserId: string, rawCircleId: string, rawFriendIds: unknown): Promise<FriendCircleSummary> {
    const circleId = validateCircleId(rawCircleId);
    const friendUserIds = validateUuidArray(rawFriendIds, 'circles.invalidMemberIds');
    const existing = await this.deps.store.findByIdForOwner(ownerUserId, circleId);
    if (!existing) throw new AppError('NOT_FOUND', 'circles.notFound');
    const acceptedIds = new Set((await this.deps.friendshipStore.listFriends(ownerUserId)).map((f) => f.userId));
    if (friendUserIds.some((id) => !acceptedIds.has(id))) throw new AppError('VALIDATION_ERROR', 'circles.memberMustBeFriend');
    const updated = await this.deps.store.replaceCircleMembers(ownerUserId, circleId, friendUserIds);
    if (!updated) throw new AppError('NOT_FOUND', 'circles.notFound');
    logger.info('Friend circle members updated', { ownerUserId, circleId, memberCount: friendUserIds.length });
    return toFriendCircleSummary(updated);
  }

  async setFriendCircles(ownerUserId: string, rawFriendUserId: string, rawCircleIds: unknown): Promise<FriendCircleSummary[]> {
    const friendUserId = validateUserId(rawFriendUserId);
    const circleIds = validateUuidArray(rawCircleIds, 'circles.invalidCircleIds');
    const acceptedIds = new Set((await this.deps.friendshipStore.listFriends(ownerUserId)).map((f) => f.userId));
    if (!acceptedIds.has(friendUserId)) throw new AppError('VALIDATION_ERROR', 'circles.memberMustBeFriend');
    const ownedIds = new Set((await this.deps.store.listByOwner(ownerUserId)).map((c) => c.id));
    if (circleIds.some((id) => !ownedIds.has(id))) throw new AppError('NOT_FOUND', 'circles.notFound');
    await this.deps.store.replaceFriendCircles(ownerUserId, friendUserId, circleIds);
    logger.info('Friend assigned to circles', { ownerUserId, friendUserId, circleCount: circleIds.length });
    return this.listCircles(ownerUserId);
  }
}
