import { describe, expect, it, vi } from 'vitest';
import type { FriendshipStore } from '../data/friendshipRepository';
import type { StoredLookupCandidate } from '../types/friendship';
import { FriendshipService } from './friendshipService';

const USER_A = '11111111-1111-4111-8111-111111111111';
const USER_B = '22222222-2222-4222-8222-222222222222';
const REQ_ID = '33333333-3333-4333-8333-333333333333';

const CANDIDATE_B: StoredLookupCandidate = {
  userId: USER_B,
  username: 'alice',
  isActive: true,
  displayName: 'Alice',
  avatarColor: 'violet',
  visibilityDisplayName: 'public',
  visibilityAvatar: 'friends',
};

function makeStore(overrides: Partial<FriendshipStore> = {}): FriendshipStore {
  return {
    getSummary: vi.fn().mockResolvedValue({ pendingIncomingCount: 1, friendsCount: 2 }),
    resolveRelationship: vi.fn().mockResolvedValue({ kind: 'authenticated', relationship: { status: 'none', requestId: null, message: null, createdAt: null } }),
    findActiveUserPreviewByLowerUsername: vi.fn().mockResolvedValue(CANDIDATE_B),
    findActiveUserById: vi.fn().mockResolvedValue(CANDIDATE_B),
    listFriends: vi.fn().mockResolvedValue([]),
    listIncomingRequests: vi.fn().mockResolvedValue([]),
    listSentRequests: vi.fn().mockResolvedValue([]),
    listBlockedUsers: vi.fn().mockResolvedValue([]),
    createRequest: vi.fn().mockResolvedValue({ id: REQ_ID, createdAt: '2026-12-12T00:00:00.000Z' }),
    acceptRequest: vi.fn().mockResolvedValue({ accepted: true, senderId: USER_A }),
    declineRequest: vi.fn().mockResolvedValue(true),
    cancelRequest: vi.fn().mockResolvedValue(true),
    unfriend: vi.fn().mockResolvedValue(true),
    blockUser: vi.fn().mockResolvedValue({ userId: USER_B, username: 'alice', blockedAt: '2026-12-12T00:00:00.000Z' }),
    unblockUser: vi.fn().mockResolvedValue(true),
    ...overrides,
  };
}

describe('FriendshipService (UT-02)', () => {
  it('applies visibility filtering on lookupByUsername and hides blocked_by_target as NOT_FOUND', async () => {
    const store = makeStore();
    const service = new FriendshipService({ store });
    const found = await service.lookupByUsername(USER_A, '@Alice');
    expect(found).toMatchObject({ userId: USER_B, username: 'alice', displayName: 'Alice', avatarColor: null, isSelf: false });
    const blocked = new FriendshipService({ store: makeStore({ resolveRelationship: vi.fn().mockResolvedValue({ kind: 'blocked_by_target', relationship: null }) }) });
    await expect(blocked.lookupByUsername(USER_A, 'alice')).rejects.toMatchObject({ messageKey: 'friendships.userNotFound' });
  });

  it('enforces invite state conflicts, 23505 race condition, and creates trimmed invites', async () => {
    const service = new FriendshipService({ store: makeStore() });
    const created = await service.sendRequest(USER_A, { targetUserId: USER_B, message: ' Hi ' });
    expect(created).toMatchObject({ id: REQ_ID, direction: 'sent', message: 'Hi', user: { userId: USER_B, avatarColor: null } });
    const conflict = new FriendshipService({
      store: makeStore({ resolveRelationship: vi.fn().mockResolvedValue({ kind: 'authenticated', relationship: { status: 'pending_incoming', requestId: REQ_ID, message: null, createdAt: null } }) }),
    });
    await expect(conflict.sendRequest(USER_A, { targetUserId: USER_B })).rejects.toMatchObject({ messageKey: 'friendships.incomingRequestExists' });
    const race = new FriendshipService({ store: makeStore({ createRequest: vi.fn().mockRejectedValue({ code: '23505' }) }) });
    await expect(race.sendRequest(USER_A, { targetUserId: USER_B })).rejects.toMatchObject({ messageKey: 'friendships.requestAlreadySent' });
  });

  it('handles accept/decline/cancel/unfriend/block/unblock and forwards cleanupHooks', async () => {
    const hook = vi.fn().mockResolvedValue(undefined);
    const store = makeStore();
    const service = new FriendshipService({ store, cleanupHooks: [hook] });
    await service.acceptRequest(USER_B, REQ_ID);
    await service.declineRequest(USER_B, REQ_ID);
    await service.cancelRequest(USER_A, REQ_ID);
    await service.unfriend(USER_A, USER_B);
    await service.blockUser(USER_A, USER_B);
    await service.unblockUser(USER_A, USER_B);
    expect(store.unfriend).toHaveBeenCalledWith(USER_A, USER_B, [hook]);
    expect(store.blockUser).toHaveBeenCalledWith(USER_A, USER_B, [hook]);
    const missing = new FriendshipService({ store: makeStore({ acceptRequest: vi.fn().mockResolvedValue({ accepted: false, senderId: null }), unfriend: vi.fn().mockResolvedValue(false), unblockUser: vi.fn().mockResolvedValue(false) }) });
    await expect(missing.acceptRequest(USER_B, REQ_ID)).rejects.toMatchObject({ messageKey: 'friendships.requestNotFound' });
    await expect(missing.unfriend(USER_A, USER_B)).rejects.toMatchObject({ messageKey: 'friendships.notFriends' });
    await expect(missing.unblockUser(USER_A, USER_B)).rejects.toMatchObject({ messageKey: 'friendships.blockNotFound' });
  });
});
