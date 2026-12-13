import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError } from '@/types/api';
import {
  getListSharing,
  getProfileLists,
  getSharedListDetail,
  getSharedWithMeLists,
  leaveSharedList,
  updateListSharing,
} from './sharedListApi';

const OWNER = { userId: 'u1', username: 'alice', displayName: 'Alice', avatarColor: 'cyan' as const };
const SHARING = { listId: 'l1', visibility: 'selected' as const, recipients: [OWNER] };
const PROFILE_LIST = {
  id: 'l1', isSystem: false, systemKey: null, entityType: 'series' as const, name: 'Top Sci-Fi',
  description: null, icon: 'star' as const, color: 'cyan' as const, tags: [], itemCount: 2,
  visibility: 'selected' as const, sharedWithCount: 1, updatedAt: '2026-12-12T00:00:00Z',
};
const SHARED_ITEM = {
  listId: 'l1', isSystem: false, systemKey: null, entityType: 'series' as const, name: 'Top Sci-Fi',
  description: null, icon: 'star' as const, color: 'cyan' as const, itemCount: 2,
  sharedAt: '2026-12-12T00:00:00Z', owner: OWNER,
};
const DETAIL = { list: PROFILE_LIST, owner: OWNER, isOwner: false, items: [] };

describe('sharedListApi (UT-03)', () => {
  afterEach(() => { vi.restoreAllMocks(); });

  it('calls sharing, profile lists, detail, shared-with-me, and leave endpoints with locale and normalizes errors', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ sharing: SHARING }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ sharing: SHARING }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ lists: [PROFILE_LIST] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(DETAIL), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ lists: [SHARED_ITEM] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: { code: 'NOT_FOUND', message: 'Missing' } }), { status: 404 }));
    vi.stubGlobal('fetch', fetchMock);
    expect(await getListSharing('l1', 'pt-BR')).toEqual(SHARING);
    expect(await updateListSharing('l1', { visibility: 'selected', recipientUserIds: ['u1'] }, 'en')).toEqual(SHARING);
    expect(await getProfileLists('alice', 'en')).toEqual([PROFILE_LIST]);
    expect(await getSharedListDetail('alice', 'l1', 'en')).toEqual(DETAIL);
    expect(await getSharedWithMeLists('en')).toEqual([SHARED_ITEM]);
    await leaveSharedList('l1', 'en');
    expect(String(fetchMock.mock.calls[0][0])).toContain('/api/lists/l1/sharing?lang=pt-BR');
    await expect(getSharedListDetail('alice', 'missing', 'en')).rejects.toBeInstanceOf(ApiClientError);
  });
});
