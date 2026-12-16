import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError } from '@/types/api';
import {
  createCircle,
  deleteCircle,
  listCircles,
  setCircleMembers,
  setFriendCircles,
  updateCircle,
} from './friendCircleApi';

const SAMPLE_CIRCLE = {
  id: 'c1',
  name: 'Family',
  color: 'cyan' as const,
  description: null,
  memberCount: 1,
  memberUserIds: ['u2'],
  members: [{ userId: 'u2', username: 'alice', displayName: 'Alice', avatarColor: 'violet' as const }],
  createdAt: '2026-12-12T00:00:00Z',
  updatedAt: '2026-12-12T00:00:00Z',
};

describe('friendCircleApi (UT-03)', () => {
  afterEach(() => { vi.restoreAllMocks(); });

  it('lists, creates, updates, deletes, and assigns memberships with locale and error normalization', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ circles: [SAMPLE_CIRCLE] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ circle: SAMPLE_CIRCLE }), { status: 201 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ circle: { ...SAMPLE_CIRCLE, name: 'Close Family' } }), { status: 200 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ circle: SAMPLE_CIRCLE }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ circles: [SAMPLE_CIRCLE] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: { code: 'CONFLICT', message: 'Duplicate' } }), { status: 409 }));
    vi.stubGlobal('fetch', fetchMock);
    expect(await listCircles('pt-BR')).toEqual([SAMPLE_CIRCLE]);
    expect((await createCircle({ name: 'Family' }, 'en')).id).toBe('c1');
    expect((await updateCircle('c1', { name: 'Close Family' }, 'en')).name).toBe('Close Family');
    await deleteCircle('c1', 'en');
    expect((await setCircleMembers('c1', ['u2'], 'en')).memberCount).toBe(1);
    expect(await setFriendCircles('u2', ['c1'], 'en')).toHaveLength(1);
    expect(String(fetchMock.mock.calls[0][0])).toContain('/api/circles?lang=pt-BR');
    await expect(createCircle({ name: 'Family' }, 'en')).rejects.toBeInstanceOf(ApiClientError);
  });
});
