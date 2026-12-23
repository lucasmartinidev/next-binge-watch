import { describe, expect, it } from 'vitest';
import type { FriendItem } from '@/types/friendship';
import type { SeriesRecommendationCandidate } from '@/types/seriesShareContext';
import { filterShareCandidates } from './shareCandidateFilters';

function makeFriend(userId: string, username: string): FriendItem {
  return {
    userId, username, displayName: username.toUpperCase(), avatarColor: 'cyan',
    friendsSince: '2026-01-01T00:00:00.000Z',
  };
}

function makeCandidate(overrides: Partial<SeriesRecommendationCandidate> & { userId: string }): SeriesRecommendationCandidate {
  return {
    username: overrides.userId, displayName: null, avatarColor: 'cyan',
    alreadyRecommendedByMe: false, lastRecommendedAt: null,
    progressHidden: false, watchStatus: null, watchedEpisodes: 0, totalEpisodes: 10, progressPercent: 0,
    visibleCustomListNames: [], subscriptionsHidden: false, activeSubscriptions: [], matchingStreamings: [],
    audioPreferenceHidden: false, audioPreference: null, preferredAudioLanguage: null, audioCompatibility: null,
    ...overrides,
  };
}

describe('filterShareCandidates (UT-04)', () => {
  const f1 = makeFriend('u1', 'alice');
  const f2 = makeFriend('u2', 'bob');
  const f3 = makeFriend('u3', 'carol');
  const f4 = makeFriend('u4', 'dora');
  const friends = [f1, f2, f3, f4];
  const candidatesById = new Map<string, SeriesRecommendationCandidate>([
    ['u1', makeCandidate({ userId: 'u1', watchStatus: 'watched', matchingStreamings: [{ streamingServiceId: 'n', name: 'Netflix', logoUrl: null }] })],
    ['u2', makeCandidate({ userId: 'u2', watchStatus: null, matchingStreamings: [{ streamingServiceId: 'n', name: 'Netflix', logoUrl: null }] })],
    ['u3', makeCandidate({ userId: 'u3', watchStatus: null, matchingStreamings: [] })],
    ['u4', makeCandidate({ userId: 'u4', progressHidden: true, watchStatus: null, matchingStreamings: [{ streamingServiceId: 'n', name: 'Netflix', logoUrl: null }] })],
  ]);

  it('combines hideAlreadySaved and onlyMatchingStreaming while keeping progressHidden friends visible', () => {
    const result = filterShareCandidates({
      friends, candidatesById, circleMemberIds: new Set(['u1', 'u2', 'u4']), search: '',
      hideAlreadySaved: true, onlyMatchingStreaming: true,
    });
    expect(result.map((f) => f.userId)).toEqual(['u2', 'u4']);
  });

  it('filters by search query across displayName and username', () => {
    const result = filterShareCandidates({
      friends, candidatesById, circleMemberIds: null, search: 'car',
      hideAlreadySaved: false, onlyMatchingStreaming: false,
    });
    expect(result.map((f) => f.userId)).toEqual(['u3']);
  });
});
