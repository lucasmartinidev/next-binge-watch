import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError } from '@/types/api';
import {
  acceptFriendRequest,
  blockUser,
  cancelFriendRequest,
  declineFriendRequest,
  getFriendshipSummary,
  listBlockedUsers,
  listFriendRequests,
  listFriends,
  lookupUserByUsername,
  sendFriendRequest,
  unblockUser,
  unfriendUser,
} from './friendshipApi';

describe('friendshipApi (UT-04)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('fetches summary, exact username lookup, lists, and unwraps response payloads', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ pendingIncomingCount: 2, friendsCount: 4 }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ user: { userId: 'u2', username: 'alice', displayName: 'Alice', avatarColor: 'violet', isSelf: false, relationship: null } }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ friends: [{ userId: 'u2', username: 'alice', displayName: 'Alice', avatarColor: 'violet', friendsSince: '2026-12-12T00:00:00Z' }] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ incoming: [], sent: [] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ blocks: [] }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    expect(await getFriendshipSummary('en')).toEqual({ pendingIncomingCount: 2, friendsCount: 4 });
    expect((await lookupUserByUsername('@alice', 'pt-BR')).username).toBe('alice');
    expect(await listFriends('en')).toHaveLength(1);
    expect(await listFriendRequests('en')).toEqual({ incoming: [], sent: [] });
    expect(await listBlockedUsers('en')).toEqual([]);
    expect(String(fetchMock.mock.calls[1][0])).toContain('/api/friendships/lookup?username=%40alice&lang=pt-BR');
  });

  it('dispatches invite, accept/decline/cancel, unfriend, and block/unblock mutations and throws ApiError on failure', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ request: { id: 'r1', direction: 'sent', user: { userId: 'u2', username: 'alice', displayName: null, avatarColor: null }, message: 'Hi', createdAt: '2026-12-12T00:00:00Z' } }), { status: 201 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ status: 'accepted' }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ status: 'declined' }), { status: 200 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ block: { userId: 'u2', username: 'alice', blockedAt: '2026-12-12T00:00:00Z' } }), { status: 201 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: { code: 'NOT_FOUND', message: 'User not found.' } }), { status: 404 }));
    vi.stubGlobal('fetch', fetchMock);
    expect((await sendFriendRequest({ targetUserId: 'u2', message: 'Hi' }, 'en')).id).toBe('r1');
    await acceptFriendRequest('r1', 'en');
    await declineFriendRequest('r1', 'en');
    await cancelFriendRequest('r1', 'en');
    await unfriendUser('u2', 'en');
    expect((await blockUser('u2', 'en')).username).toBe('alice');
    await unblockUser('u2', 'en');
    await expect(lookupUserByUsername('missing', 'en')).rejects.toBeInstanceOf(ApiClientError);
  });
});
