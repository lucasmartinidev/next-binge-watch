import type { ListBadgeSummary } from './list';
import type { Locale } from './locale';
import type { TvmazeCastCredit, TvmazeCrewCredit } from './tvmaze';

export type CollaborationPersonSuggestion = {
  id: number;
  name: string;
  imageUrl: string | null;
  country: string | null;
  tvmazeUrl: string;
  lists: ListBadgeSummary[];
};

export type CollaborationPeopleSuggestResponse = {
  query: string;
  total: number;
  items: CollaborationPersonSuggestion[];
};

export type CollaborationSearchRequest = {
  personIds: number[];
};

export type CollaborationPersonSummary = {
  id: number;
  name: string;
  imageUrl: string | null;
  country: string | null;
  tvmazeUrl: string;
};

export type CollaborationCreditEntry = {
  creditType: 'cast' | 'crew';
  role: string;
};

export type CollaborationContributor = {
  personId: number;
  personName: string;
  imageUrl: string | null;
  credits: CollaborationCreditEntry[];
};

export type CollaborationSeriesItem = {
  seriesId: number;
  seriesName: string;
  imageUrl: string | null;
  premieredYear: string | null;
  rating: number | null;
  genres: string[];
  tvmazeUrl: string;
  matchCount: number;
  totalSelected: number;
  isFullMatch: boolean;
  contributors: CollaborationContributor[];
  lists: ListBadgeSummary[];
};

export type CollaborationSearchResponse = {
  selectedPeople: CollaborationPersonSummary[];
  total: number;
  items: CollaborationSeriesItem[];
  partialData: boolean;
  failedPersonIds: number[];
};

export type PersonCreditsBundle = {
  castCredits: TvmazeCastCredit[];
  crewCredits: TvmazeCrewCredit[];
};

export type CollaborationSuggestInput = {
  query: string;
  limit: number;
  userId: string;
};

export type CollaborationSearchInput = {
  personIds: number[];
  locale: Locale;
  userId: string;
};
