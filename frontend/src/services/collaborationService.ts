import type {
  CollaborationPeopleSuggestResponse,
  CollaborationSearchResponse,
} from '@/types/collaboration';
import type { Locale } from '@/types/locale';
import { apiRequest } from './apiClient';

const DEFAULT_SUGGEST_LIMIT = 10;

export function suggestCollaborationPeople(input: {
  query: string;
  limit?: number;
  locale: Locale;
  signal?: AbortSignal;
}): Promise<CollaborationPeopleSuggestResponse> {
  const params = new URLSearchParams({
    q: input.query,
    limit: String(input.limit ?? DEFAULT_SUGGEST_LIMIT),
  });
  return apiRequest<CollaborationPeopleSuggestResponse>(`/api/collaborations/people?${params.toString()}`, {
    locale: input.locale,
    signal: input.signal,
  });
}

export function searchCollaborations(input: {
  personIds: number[];
  locale: Locale;
  signal?: AbortSignal;
}): Promise<CollaborationSearchResponse> {
  return apiRequest<CollaborationSearchResponse>('/api/collaborations/search', {
    method: 'POST',
    body: { personIds: input.personIds },
    locale: input.locale,
    signal: input.signal,
  });
}
