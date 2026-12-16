import { describe, expect, it, vi } from 'vitest';
import type { FriendCircleStore } from '../data/friendCircleRepository';
import type { StoredFriendCircleRow } from '../types/friendCircle';
import { FriendCircleService } from './friendCircleService';

const OWNER = '11111111-1111-4111-8111-111111111111';
const FRIEND = '22222222-2222-4222-8222-222222222222';
const STRANGER = '33333333-3333-4333-8333-333333333333';
const CIRCLE = '44444444-4444-4444-8444-444444444444';

function makeCircle(overrides: Partial<StoredFriendCircleRow> = {}): StoredFriendCircleRow {
  return {
    id: CIRCLE,
    userId: OWNER,
    name: 'English Class',
    color: 'violet',
    description: null,
    members: [],
    createdAt: '2026-12-12T00:00:00.000Z',
    updatedAt: '2026-12-12T00:00:00.000Z',
    ...overrides,
  };
}

function makeDeps(overrides: Partial<FriendCircleStore> = {}) {
  const store: FriendCircleStore = {
    listByOwner: vi.fn().mockResolvedValue([makeCircle()]),
    findByIdForOwner: vi.fn().mockResolvedValue(makeCircle()),
    findByLowerName: vi.fn().mockResolvedValue(false),
    create: vi.fn().mockResolvedValue(makeCircle()),
    update: vi.fn().mockResolvedValue(makeCircle({ name: 'Updated' })),
    delete: vi.fn().mockResolvedValue(true),
    replaceCircleMembers: vi.fn().mockResolvedValue(makeCircle({ members: [{ userId: FRIEND, username: 'bob', displayName: 'Bob', avatarColor: 'cyan' }] })),
    replaceFriendCircles: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
  const friendshipStore = {
    listFriends: vi.fn().mockResolvedValue([{ userId: FRIEND, username: 'bob', displayName: 'Bob', avatarColor: 'cyan', friendsSince: '2026-12-01T00:00:00.000Z' }]),
  };
  return { store, friendshipStore, service: new FriendCircleService({ store, friendshipStore }) };
}

describe('FriendCircleService (UT-02)', () => {
  it('enforces per-owner name uniqueness and owner-only 404 isolation', async () => {
    const dup = makeDeps({ findByLowerName: vi.fn().mockResolvedValue(true) }).service;
    await expect(dup.createCircle(OWNER, { name: 'english class' })).rejects.toMatchObject({ messageKey: 'circles.nameTaken' });
    const race = makeDeps({ create: vi.fn().mockRejectedValue({ code: '23505' }) }).service;
    await expect(race.createCircle(OWNER, { name: 'Family' })).rejects.toMatchObject({ messageKey: 'circles.nameTaken' });
    const foreign = makeDeps({ update: vi.fn().mockResolvedValue(null), delete: vi.fn().mockResolvedValue(false) }).service;
    await expect(foreign.updateCircle(OWNER, CIRCLE, { name: 'X' })).rejects.toMatchObject({ messageKey: 'circles.notFound' });
    await expect(foreign.deleteCircle(OWNER, CIRCLE)).rejects.toMatchObject({ messageKey: 'circles.notFound' });
  });

  it('rejects non-friend members and foreign circles when assigning memberships', async () => {
    const { service, store } = makeDeps();
    await expect(service.setCircleMembers(OWNER, CIRCLE, [STRANGER])).rejects.toMatchObject({ messageKey: 'circles.memberMustBeFriend' });
    const ok = await service.setCircleMembers(OWNER, CIRCLE, [FRIEND]);
    expect(ok.memberCount).toBe(1);
    expect(ok.memberUserIds).toEqual([FRIEND]);
    await expect(service.setFriendCircles(OWNER, STRANGER, [CIRCLE])).rejects.toMatchObject({ messageKey: 'circles.memberMustBeFriend' });
    await expect(service.setFriendCircles(OWNER, FRIEND, [STRANGER])).rejects.toMatchObject({ messageKey: 'circles.notFound' });
    await service.setFriendCircles(OWNER, FRIEND, [CIRCLE]);
    expect(store.replaceFriendCircles).toHaveBeenCalledWith(OWNER, FRIEND, [CIRCLE]);
  });
});
