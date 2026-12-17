import { AUTH_EN_DICTIONARY } from './authEn';
import { COLLABORATIONS_EN_DICTIONARY } from './collaborationsEn';
import { FRIEND_CIRCLE_EN_DICTIONARY } from './friendCircleEn';
import { FRIENDSHIP_EN_DICTIONARY } from './friendshipEn';
import { LIST_EN_DICTIONARY } from './listEn';
import { NAVIGATION_UX_EN_DICTIONARY } from './navigationUxEn';
import { SERIES_AVAILABILITY_EN_DICTIONARY } from './seriesAvailabilityEn';
import { SERIES_SHARE_EN_DICTIONARY } from './seriesShareEn';
import { SHARED_LIST_EN_DICTIONARY } from './sharedListEn';
import { STREAMING_SERVICES_EN_DICTIONARY } from './streamingServicesEn';
import { SUBSCRIPTIONS_EN_DICTIONARY } from './subscriptionsEn';
import { USER_PROFILE_EN_DICTIONARY } from './userProfileEn';
import { WATCH_STREAMINGS_EN_DICTIONARY } from './watchStreamingsEn';

export const EN_DICTIONARY = {
  appName: 'NEXT BINGE WATCH',
  navHome: 'Home',
  navWatchlist: 'Watchlist',
  languageLabel: 'Language',
  statusOnline: 'API Online',
  statusOffline: 'API Offline',
  statusChecking: 'Checking API',
  attributionPrefix: 'Data provided by',
  attributionLicense: 'under CC BY-SA.',
  loading: 'Loading...',
  retry: 'Try again',
  notFoundTitle: 'Page not found',
  notFoundBody: 'The page you requested does not exist.',
  backHome: 'Back to home',
  searchTitle: 'Find your next series or favorite creator',
  searchPlaceholder: 'Search series title or person name...',
  searchSubmit: 'Search',
  searchClear: 'Clear',
  searchValidationEmpty: 'Enter at least 1 character to search.',
  scopeAll: 'All',
  scopeSeries: 'Series',
  scopePerson: 'People',
  badgeSeries: 'Series',
  badgePerson: 'Person',
  searchEmptyTitle: 'No results found',
  searchEmptyBody: 'Try another partial title or person name.',
  searchResultsCount: 'results found',
  nextBingeHeading: 'Next Binge Watch',
  nextBingeOpen: 'View profile',
  nextBingeAdd: 'Add to watchlist',
  nextBingeAdded: 'In watchlist',
  nextBingeAnother: 'Show another',
  nextBingeEmpty: 'No recommendations available right now.',
  seriesOriginalTitle: 'Original title',
  seriesNoSummary: 'No synopsis available.',
  seriesPartialWarning: 'Some crew or localized details could not be loaded.',
  seriesCastHeading: 'Cast',
  seriesCrewHeading: 'Crew',
  seriesNoCast: 'No cast listed.',
  seriesNoCrew: 'No crew listed.',
  seriesSeasonsHeading: 'Seasons & Episodes',
  seriesNoEpisodes: 'No episodes listed.',
  seriesSeasonLabel: 'Season',
  seriesMarkSeason: 'Mark season watched',
  seriesUnmarkSeason: 'Unmark season',
  seriesWatched: 'Watched',
  seriesNextEpisode: 'Next episode',
  seriesViewOnTvmaze: 'View on TVmaze',
  watchlistAdd: 'Add to watchlist',
  watchlistRemove: 'Remove from watchlist',
  watchlistStatusLabel: 'Watch status',
  statusWantToWatch: 'Want to Watch',
  statusWatching: 'Watching',
  statusWatched: 'Watched',
  watchlistTitle: 'My Watchlist',
  watchlistEmptyTitle: 'Your watchlist is empty',
  watchlistEmptyBody: 'Search for a series and add it to start tracking episodes.',
  watchlistEpisodesProgress: 'episodes',
  personCountry: 'Country',
  personBirthday: 'Born',
  personDeathday: 'Died',
  personGender: 'Gender',
  personCastCredits: 'Cast Credits',
  personCrewCredits: 'Crew Credits',
  personNoCredits: 'No credited series found.',
  personPartialWarning: 'Some credits could not be loaded.',
  unknownValue: 'Unknown',
  genericError: 'Something went wrong. Please try again.',
  ...LIST_EN_DICTIONARY,
  ...AUTH_EN_DICTIONARY,
  ...COLLABORATIONS_EN_DICTIONARY,
  ...STREAMING_SERVICES_EN_DICTIONARY,
  ...SUBSCRIPTIONS_EN_DICTIONARY,
  ...WATCH_STREAMINGS_EN_DICTIONARY,
  ...SERIES_AVAILABILITY_EN_DICTIONARY,
  ...USER_PROFILE_EN_DICTIONARY,
  ...FRIENDSHIP_EN_DICTIONARY,
  ...FRIEND_CIRCLE_EN_DICTIONARY,
  ...SHARED_LIST_EN_DICTIONARY, ...SERIES_SHARE_EN_DICTIONARY, ...NAVIGATION_UX_EN_DICTIONARY,
};

export type TranslationDictionary = typeof EN_DICTIONARY;
export type TranslationKey = keyof TranslationDictionary;
