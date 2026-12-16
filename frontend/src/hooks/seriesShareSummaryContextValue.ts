import { createContext } from 'react';
import type { SeriesShareSummary } from '@/types/seriesShare';

export type SeriesShareSummaryContextValue = {
  summary: SeriesShareSummary;
  loading: boolean;
  refreshUnreadCount: () => Promise<void>;
};

export const DEFAULT_SERIES_SHARE_SUMMARY: SeriesShareSummary = {
  unreadCount: 0,
};

export const SeriesShareSummaryContext = createContext<SeriesShareSummaryContextValue | null>(null);
