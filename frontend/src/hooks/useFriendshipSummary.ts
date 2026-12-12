import { useContext } from 'react';
import {
  DEFAULT_FRIENDSHIP_SUMMARY,
  FriendshipSummaryContext,
  type FriendshipSummaryContextValue,
} from './friendshipSummaryContextValue';

const FALLBACK_VALUE: FriendshipSummaryContextValue = {
  summary: DEFAULT_FRIENDSHIP_SUMMARY,
  loading: false,
  refreshSummary: async () => undefined,
};

export function useFriendshipSummary(): FriendshipSummaryContextValue {
  return useContext(FriendshipSummaryContext) ?? FALLBACK_VALUE;
}
