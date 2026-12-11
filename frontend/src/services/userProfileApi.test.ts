import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError } from '@/types/api';
import { getOwnProfile, getUserProfile, updateOwnProfile } from './userProfileApi';

describe('userProfileApi (UT-04)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('fetches own profile and username profile with encoded username and locale', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ profile: { userId: 'u1', isOwner: true } }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ profile: { userId: 'u2', isOwner: false } }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const own = await getOwnProfile('en');
    expect(own.userId).toBe('u1');
    expect(fetchMock.mock.calls[0][0]).toBe('/api/profile?lang=en');
    const other = await getUserProfile('@alice', 'pt-BR');
    expect(other.userId).toBe('u2');
    expect(fetchMock.mock.calls[1][0]).toBe('/api/profiles/%40alice?lang=pt-BR');
  });

  it('sends PATCH /api/profile and propagates ApiClientError on failure', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ profile: { userId: 'u1', displayName: 'New' } }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: { code: 'VALIDATION_ERROR', message: 'Bad country' } }), { status: 400 }));
    vi.stubGlobal('fetch', fetchMock);
    const updated = await updateOwnProfile({ displayName: 'New' }, 'en');
    expect(updated.displayName).toBe('New');
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: 'PATCH', body: JSON.stringify({ displayName: 'New' }) });
    await expect(updateOwnProfile({ country: 'BRA' }, 'en')).rejects.toMatchObject({
      status: 400,
      code: 'VALIDATION_ERROR',
      message: 'Bad country',
    } satisfies Partial<ApiClientError>);
  });
});
