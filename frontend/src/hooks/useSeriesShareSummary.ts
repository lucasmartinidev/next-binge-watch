import { useContext } from 'react';
import { DEFAULT_SERIES_SHARE_SUMMARY, SeriesShareSummaryContext } from './seriesShareSummaryContextValue';

export function useSeriesShareSummary() {
  const ctx = useContext(SeriesShareSummaryContext);
  if (!ctx) {
    return {
      summary: DEFAULT_SERIES_SHARE_SUMMARY,
      loading: false,
      refreshUnreadCount: async () => undefined,
    };
  }
  return ctx;
}
