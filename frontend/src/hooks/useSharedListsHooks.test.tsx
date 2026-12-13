import type { ReactNode } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as sharedListApi from '@/services/sharedListApi';
import * as watchlistService from '@/services/watchlistService';
import { ApiClientError } from '@/types/api';
import { I18nProvider } from '@/i18n/I18nContext';
import { useListSharing } from './useListSharing';
import { useProfileLists } from './useProfileLists';
import { useSharedListDetail } from './useSharedListDetail';
import { useSharedWithMeLists } from './useSharedWithMeLists';

const wrapper = ({ children }: { children: ReactNode }) => <I18nProvider>{children}</I18nProvider>;
const OWNER = { userId: 'u1', username: 'alice', displayName: 'Alice', avatarColor: 'cyan' as const };
const SHARING = { listId: 'l1', visibility: 'friends' as const, recipients: [] };

describe('shared list hooks', () => {
  afterEach(() => { vi.restoreAllMocks(); });

  it('useListSharing loads and saves sharing config', async () => {
    vi.spyOn(sharedListApi, 'getListSharing').mockResolvedValue(SHARING);
    vi.spyOn(sharedListApi, 'updateListSharing').mockResolvedValue({ ...SHARING, visibility: 'public' });
    const { result } = renderHook(() => useListSharing('l1'), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.sharing?.visibility).toBe('friends');
    await act(async () => { await result.current.save({ visibility: 'public' }); });
    expect(result.current.sharing?.visibility).toBe('public');
  });

  it('useProfileLists and useSharedWithMeLists load and leave shares', async () => {
    vi.spyOn(sharedListApi, 'getProfileLists').mockResolvedValue([]);
    vi.spyOn(sharedListApi, 'getSharedWithMeLists').mockResolvedValue([
      {
        listId: 'l1', isSystem: false, systemKey: null, entityType: 'series', name: 'Sci-Fi',
        description: null, icon: 'star', color: 'cyan', itemCount: 1, sharedAt: '2026-12-12T00:00:00Z', owner: OWNER,
      },
    ]);
    vi.spyOn(sharedListApi, 'leaveSharedList').mockResolvedValue();
    const { result: prof } = renderHook(() => useProfileLists('alice'), { wrapper });
    const { result: hub } = renderHook(() => useSharedWithMeLists(), { wrapper });
    await waitFor(() => expect(prof.current.loading).toBe(false));
    await waitFor(() => expect(hub.current.loading).toBe(false));
    expect(hub.current.lists).toHaveLength(1);
    await act(async () => { await hub.current.leave('l1'); });
    expect(hub.current.lists).toHaveLength(0);
  });

  it('useSharedListDetail handles 404 and quickAddSeries', async () => {
    vi.spyOn(sharedListApi, 'getSharedListDetail').mockRejectedValueOnce(new ApiClientError(404, 'NOT_FOUND', 'Missing'));
    const { result: missing } = renderHook(() => useSharedListDetail('alice', 'bad'), { wrapper });
    await waitFor(() => expect(missing.current.notFound).toBe(true));

    vi.spyOn(sharedListApi, 'getSharedListDetail').mockResolvedValueOnce({
      list: { id: 'l1', isSystem: false, systemKey: null, entityType: 'series', name: 'Sci-Fi', description: null, icon: 'star', color: 'cyan', tags: [], itemCount: 1, updatedAt: '2026-12-12T00:00:00Z' },
      owner: OWNER, isOwner: false,
      items: [{
        seriesId: 1, name: 'Dark', localizedName: null, imageUrl: null, genres: ['Sci-Fi'], rating: 9,
        tvmazeUrl: 'https://tvmaze.com/shows/1', ownerStatus: 'watching', ownerWatchedEpisodes: 3,
        ownerTotalEpisodes: 10, ownerProgressPercent: 30, viewerInWatchlist: false, viewerStatus: null,
      }],
    });
    vi.spyOn(watchlistService, 'addToWatchlist').mockResolvedValue({} as never);
    const { result: ok } = renderHook(() => useSharedListDetail('alice', 'l1'), { wrapper });
    await waitFor(() => expect(ok.current.loading).toBe(false));
    await act(async () => { await ok.current.quickAddSeries(1); });
    const first = ok.current.detail?.items[0];
    expect(first && 'viewerInWatchlist' in first ? first.viewerInWatchlist : false).toBe(true);
  });
});
