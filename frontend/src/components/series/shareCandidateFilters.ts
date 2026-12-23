import type { FriendItem } from '@/types/friendship';
import type { SeriesRecommendationCandidate } from '@/types/seriesShareContext';

export type ShareCandidateFilterOptions = {
  friends: FriendItem[];
  candidatesById: Map<string, SeriesRecommendationCandidate>;
  circleMemberIds: Set<string> | null;
  search: string;
  hideAlreadySaved: boolean;
  onlyMatchingStreaming: boolean;
};

function matchesSearch(friend: FriendItem, rawQuery: string): boolean {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return true;
  return (
    friend.username.toLowerCase().includes(query) ||
    (friend.displayName?.toLowerCase().includes(query) ?? false)
  );
}

function matchesContextFilters(
  candidate: SeriesRecommendationCandidate | undefined,
  hideAlreadySaved: boolean,
  onlyMatchingStreaming: boolean,
): boolean {
  if (!candidate) return !onlyMatchingStreaming;
  if (hideAlreadySaved && !candidate.progressHidden && candidate.watchStatus !== null) {
    return false;
  }
  if (onlyMatchingStreaming && candidate.matchingStreamings.length === 0) {
    return false;
  }
  return true;
}

export function filterShareCandidates(options: ShareCandidateFilterOptions): FriendItem[] {
  return options.friends.filter((friend) => {
    if (options.circleMemberIds && !options.circleMemberIds.has(friend.userId)) return false;
    if (!matchesSearch(friend, options.search)) return false;
    return matchesContextFilters(
      options.candidatesById.get(friend.userId),
      options.hideAlreadySaved,
      options.onlyMatchingStreaming,
    );
  });
}
