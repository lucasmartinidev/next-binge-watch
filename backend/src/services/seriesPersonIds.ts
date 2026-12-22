import type { SeriesProfile } from '../types/series';
import type { TvmazeCrewMember, TvmazeShow } from '../types/tvmaze';

export function collectSeriesPersonIds(show: TvmazeShow, crew: TvmazeCrewMember[] | null): number[] {
  const ids = new Set<number>();
  for (const member of show._embedded?.cast ?? []) ids.add(member.person.id);
  for (const member of crew ?? []) ids.add(member.person.id);
  return [...ids];
}

export function collectProfilePersonIds(profile: SeriesProfile): number[] {
  const ids = new Set<number>();
  for (const member of profile.cast) ids.add(member.personId);
  for (const member of profile.crew ?? []) ids.add(member.personId);
  return [...ids];
}
