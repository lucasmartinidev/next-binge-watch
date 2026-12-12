import { createContext } from 'react';
import type { FriendshipSummary } from '@/types/friendship';

export type FriendshipSummaryContextValue = {
  summary: FriendshipSummary;
  loading: boolean;
  refreshSummary: () => Promise<void>;
};

export const DEFAULT_FRIENDSHIP_SUMMARY: FriendshipSummary = {
  pendingIncomingCount: 0,
  friendsCount: 0,
};

export const FriendshipSummaryContext = createContext<FriendshipSummaryContextValue | null>(null);
